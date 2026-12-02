import type {
	HotspotObservation,
	MarketObservation,
	Observations,
	SignalObservation,
	StationObservation,
	StrongholdCarrierObservation,
	SystemObservation
} from '@punya/db';
import {
	normalisePower,
	type ConflictProgress,
	type Power,
	type PowerplayState
} from '@punya/domain';
import { arrayOf, isDefined, isInteger, isRecord, numberOrNull, parseDate } from '../json.ts';
import { serviceFromJournal } from '../station-services.ts';
import { isStrongholdCarrierName, STRONGHOLD_CARRIER_STATION_TYPE } from '../stronghold-carrier.ts';

/** The schemas we read; messages on others, including the `/test` variants, are ignored. */
const SCHEMAS = {
	journal: 'https://eddn.edcd.io/schemas/journal/1',
	commodity: 'https://eddn.edcd.io/schemas/commodity/3',
	fssSignalDiscovered: 'https://eddn.edcd.io/schemas/fsssignaldiscovered/1'
} as const;

const POWERPLAY_STATES: ReadonlySet<string> = new Set<PowerplayState>([
	'Unoccupied',
	'Exploited',
	'Fortified',
	'Stronghold'
]);

/** Journal events that report the system the commander is in, with its Powerplay standing. */
const SYSTEM_EVENTS: ReadonlySet<string> = new Set(['FSDJump', 'Location', 'CarrierJump']);

/**
 * The records worth storing from one EDDN message, or `undefined` when it holds none: it's on a
 * schema or event we don't read, from a Legacy client, or malformed.
 */
export function parseEddnMessage(json: string): Observations | undefined {
	const envelope = parseJson(json);
	if (!isRecord(envelope) || !isRecord(envelope.header) || !isRecord(envelope.message)) {
		return undefined;
	}
	if (!isLiveGameVersion(envelope.header.gameversion)) return undefined;
	const message = envelope.message;
	if (isDatedAfterReceipt(message.timestamp, envelope.header.gatewayTimestamp)) return undefined;
	switch (envelope.$schemaRef) {
		case SCHEMAS.journal:
			return parseJournal(message);
		case SCHEMAS.commodity: {
			const market = parseMarket(message);
			return market === undefined ? undefined : { markets: [market] };
		}
		case SCHEMAS.fssSignalDiscovered:
			return parseSignals(message);
		default:
			return undefined;
	}
}

/** FSS signal types worth storing, by the kind we store them as. */
const SIGNAL_KINDS: ReadonlyMap<unknown, SignalObservation['kind']> = new Map([
	// Non-dockable megaships; dockable ones come as `StationMegaShip`.
	['Megaship', 'megaship'],
	['ResourceExtraction', 'resource-extraction-site'],
	['Combat', 'conflict-zone']
]);

function parseSignals(message: Record<string, unknown>): Observations | undefined {
	const { SystemAddress: systemId64 } = message;
	const observedAt = parseDate(message.timestamp);
	if (typeof systemId64 !== 'bigint' || observedAt === undefined) return undefined;
	const rawSignals = arrayOf(message.signals).filter(isRecord);
	const signals = rawSignals.flatMap((raw): SignalObservation[] => {
		const { SignalType: type, SignalName: name } = raw;
		const kind = SIGNAL_KINDS.get(type);
		const signalObservedAt = parseDate(raw.timestamp);
		if (kind === undefined || typeof name !== 'string' || signalObservedAt === undefined) {
			return [];
		}
		return [{ systemId64, kind, name: withoutInstanceIndex(name), observedAt: signalObservedAt }];
	});
	const carrier = strongholdCarrierAmong(systemId64, observedAt, rawSignals);
	return { signals, strongholdCarriers: carrier === undefined ? [] : [carrier] };
}

/**
 * What a batch of signals tells of a Stronghold Carrier: present when one is among them, absent
 * when they are the list of stations the game gives on arrival and it isn't, and nothing otherwise.
 * An arrival list holds the system's nav beacon and its permanent stations; a signal scanned on its
 * own, or a fleet carrier jumping in, comes alone.
 */
function strongholdCarrierAmong(
	systemId64: bigint,
	observedAt: Date,
	signals: readonly Record<string, unknown>[]
): StrongholdCarrierObservation | undefined {
	const present = signals.some(
		(s) => typeof s.SignalName === 'string' && isStrongholdCarrierName(s.SignalName)
	);
	if (present) return { systemId64, present, observedAt };
	const types = signals.map((s) => s.SignalType);
	const isArrivalList =
		types.includes('NavBeacon') &&
		types.some((t) => typeof t === 'string' && isPermanentStation(t));
	return isArrivalList ? { systemId64, present, observedAt } : undefined;
}

/** Signal types of stations that stay put: starports and outposts, not carriers or megaships. */
function isPermanentStation(signalType: string): boolean {
	return (
		signalType === 'Outpost' ||
		(signalType.startsWith('Station') && signalType !== 'StationMegaShip')
	);
}

/**
 * A signal name without the instance index that tells apart several conflict zones of the same
 * intensity, such as `$Warzone_PointRace_Low:#index=2;`, so each intensity is stored once.
 */
function withoutInstanceIndex(name: string): string {
	return name.replace(/:#index=\d+;$/, ';');
}

function parseJournal(message: Record<string, unknown>): Observations | undefined {
	if (typeof message.event === 'string' && SYSTEM_EVENTS.has(message.event)) {
		const system = parseSystem(message);
		if (system === undefined) return undefined;
		const carrier = dockedAtStrongholdCarrier(message) ?? notAStronghold(system);
		return { systems: [system], strongholdCarriers: carrier === undefined ? [] : [carrier] };
	}
	if (message.event === 'Docked') {
		const station = parseStation(message);
		if (station === undefined) return undefined;
		const carrier = dockedAtStrongholdCarrier(message);
		return { stations: [station], strongholdCarriers: carrier === undefined ? [] : [carrier] };
	}
	if (message.event === 'SAASignalsFound') {
		const hotspots = parseHotspots(message);
		return hotspots === undefined ? undefined : { hotspots };
	}
	return undefined;
}

/** A Stronghold Carrier seen present because the commander is docked at it. */
function dockedAtStrongholdCarrier(
	raw: Record<string, unknown>
): StrongholdCarrierObservation | undefined {
	const { StationName: name, SystemAddress: systemId64 } = raw;
	const observedAt = parseDate(raw.timestamp);
	if (typeof name !== 'string' || !isStrongholdCarrierName(name)) return undefined;
	if (typeof systemId64 !== 'bigint' || observedAt === undefined) return undefined;
	// Location names the station only when docked, but say so anyway.
	if (raw.event === 'Location' && raw.Docked !== true) return undefined;
	return { systemId64, present: true, observedAt };
}

/** A Stronghold Carrier seen absent because the system is no longer a Stronghold, which it needs. */
function notAStronghold(system: SystemObservation): StrongholdCarrierObservation | undefined {
	return system.powerplayState === 'Stronghold'
		? undefined
		: { systemId64: system.id64, present: false, observedAt: system.observedAt };
}

/**
 * A ring's hotspots, as mapping it with surface probes reports them. Planets report their signals
 * through the same event, so only bodies named as rings count.
 */
function parseHotspots(raw: Record<string, unknown>): HotspotObservation[] | undefined {
	const { BodyName: ringName, SystemAddress: systemId64 } = raw;
	if (typeof ringName !== 'string' || !ringName.endsWith(' Ring')) return undefined;
	if (typeof systemId64 !== 'bigint') return undefined;
	const observedAt = parseDate(raw.timestamp);
	if (observedAt === undefined) return undefined;
	return arrayOf(raw.Signals).flatMap((signal): HotspotObservation[] => {
		if (!isRecord(signal)) return [];
		const { Type: symbol, Count: count } = signal;
		return typeof symbol === 'string' && isInteger(count) && count > 0
			? [{ systemId64, ringName, commodity: symbol.toLowerCase(), count, observedAt }]
			: [];
	});
}

function parseMarket(raw: Record<string, unknown>): MarketObservation | undefined {
	const { marketId: stationId } = raw;
	const observedAt = parseDate(raw.timestamp);
	if (!isInteger(stationId) || observedAt === undefined) return undefined;
	const commodities = new Map<string, MarketObservation['commodities'][number]>();
	for (const line of arrayOf(raw.commodities)) {
		if (!isRecord(line)) continue;
		const { name, buyPrice, sellPrice, stock, demand } = line;
		if (
			typeof name !== 'string' ||
			!isInteger(buyPrice) ||
			!isInteger(sellPrice) ||
			!isInteger(stock) ||
			!isInteger(demand)
		) {
			continue;
		}
		// Lowercased, as the journal's symbols differ only in case between sources.
		const commodity = name.toLowerCase();
		commodities.set(commodity, { commodity, buyPrice, sellPrice, stock, demand });
	}
	return { stationId, observedAt, commodities: [...commodities.values()] };
}

function parseStation(raw: Record<string, unknown>): StationObservation | undefined {
	const { MarketID: id, SystemAddress: systemId64, StationName: name, StationType: type } = raw;
	if (!isInteger(id) || typeof systemId64 !== 'bigint') return undefined;
	if (typeof name !== 'string' || typeof type !== 'string') return undefined;
	const observedAt = parseDate(raw.timestamp);
	if (observedAt === undefined) return undefined;
	return {
		id,
		systemId64,
		name,
		// The journal types a Stronghold Carrier as a planetary port.
		type: isStrongholdCarrierName(name) ? STRONGHOLD_CARRIER_STATION_TYPE : type,
		landingPad: largestPad(raw.LandingPads),
		services: arrayOf(raw.StationServices)
			.filter((s): s is string => typeof s === 'string')
			.map(serviceFromJournal),
		distanceToArrivalLs: numberOrNull(raw.DistFromStarLS),
		observedAt
	};
}

function largestPad(raw: unknown): StationObservation['landingPad'] {
	if (!isRecord(raw)) return null;
	if (isPositive(raw.Large)) return 'L';
	if (isPositive(raw.Medium)) return 'M';
	if (isPositive(raw.Small)) return 'S';
	return null;
}

function isPositive(raw: unknown): boolean {
	return typeof raw === 'number' && raw > 0;
}

/** How far a message's time may run ahead of the relay's, for clocks a little fast. */
const CLOCK_TOLERANCE_MS = 5 * 60 * 1000;

/**
 * Whether a message is dated after the relay received it, by more than a fast clock explains. A
 * record dated in the future would block every real update until that date, as writes are
 * newer-only.
 */
function isDatedAfterReceipt(timestamp: unknown, gatewayTimestamp: unknown): boolean {
	const dated = parseDate(timestamp);
	const received = parseDate(gatewayTimestamp);
	if (dated === undefined || received === undefined) return false;
	return dated.getTime() > received.getTime() + CLOCK_TOLERANCE_MS;
}

/**
 * Whether a message comes from the Live galaxy: a 4.x or later client, or the Companion API's Live
 * endpoints (`CAPI-Live-market`). Legacy clients send 3.x or `CAPI-Legacy-…`, and some senders
 * send nothing at all.
 */
function isLiveGameVersion(raw: unknown): boolean {
	if (typeof raw !== 'string') return false;
	if (raw.startsWith('CAPI-Live-')) return true;
	const major = /^(\d+)\./.exec(raw)?.[1];
	return major !== undefined && Number(major) >= 4;
}

function parseSystem(raw: Record<string, unknown>): SystemObservation | undefined {
	const { StarSystem: name, SystemAddress: id64, StarPos: position, Population: population } = raw;
	if (typeof name !== 'string' || typeof id64 !== 'bigint') return undefined;
	if (typeof population !== 'number' || population <= 0) return undefined;
	const [x, y, z] = arrayOf(position);
	if (typeof x !== 'number' || typeof y !== 'number' || typeof z !== 'number') return undefined;

	const state = raw.PowerplayState ?? 'Unoccupied';
	if (typeof state !== 'string' || !POWERPLAY_STATES.has(state)) return undefined;
	const controllingPower = powerOf(raw.ControllingPower);
	if (state !== 'Unoccupied' && controllingPower === undefined) return undefined;

	const observedAt = parseDate(raw.timestamp);
	if (observedAt === undefined) return undefined;

	return {
		id64,
		name,
		x,
		y,
		z,
		powerplayState: state as PowerplayState,
		controllingPower: controllingPower ?? null,
		powers: arrayOf(raw.Powers).map(powerOf).filter(isDefined),
		stateProgress: numberOrNull(raw.PowerplayStateControlProgress),
		reinforcement: numberOrNull(raw.PowerplayStateReinforcement),
		undermining: numberOrNull(raw.PowerplayStateUndermining),
		conflictProgress: arrayOf(raw.PowerplayConflictProgress)
			.map(conflictProgressOf)
			.filter(isDefined),
		observedAt
	};
}

function conflictProgressOf(raw: unknown): ConflictProgress | undefined {
	if (!isRecord(raw) || typeof raw.ConflictProgress !== 'number') return undefined;
	const power = powerOf(raw.Power);
	return power === undefined ? undefined : { power, progress: raw.ConflictProgress };
}

function powerOf(raw: unknown): Power | undefined {
	return typeof raw === 'string' ? normalisePower(raw) : undefined;
}

/**
 * Parses a message, reading `SystemAddress` as a bigint from its source text: system addresses can
 * exceed 2^53, which a plain `JSON.parse` would round.
 */
function parseJson(text: string): unknown {
	try {
		return JSON.parse(text, (key, value: unknown, context?: { source?: string }) =>
			key === 'SystemAddress' && typeof value === 'number' && context?.source !== undefined
				? BigInt(context.source)
				: value
		);
	} catch {
		return undefined;
	}
}
