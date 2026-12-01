import type {
	HotspotObservation,
	MarketObservation,
	Observations,
	RingObservation,
	StationObservation,
	SystemObservation
} from '@punya/db';
import {
	normalisePower,
	type ConflictProgress,
	type Power,
	type PowerplayState
} from '@punya/domain';

const POWERPLAY_STATES: ReadonlySet<string> = new Set<PowerplayState>([
	'Unoccupied',
	'Exploited',
	'Fortified',
	'Stronghold'
]);

/**
 * Spansh's station types under the names the journal's `StationType` uses, so stations read the
 * same whichever source wrote them. Types not listed are stored as Spansh writes them.
 */
const JOURNAL_STATION_TYPES: Readonly<Record<string, string>> = {
	'Asteroid base': 'AsteroidBase',
	'Coriolis Starport': 'Coriolis',
	'Dodec Starport': 'Dodec',
	'Drake-Class Carrier': 'FleetCarrier',
	'Mega ship': 'MegaShip',
	'Ocellus Starport': 'Ocellus',
	'Orbis Starport': 'Orbis',
	Outpost: 'Outpost',
	'Planetary Construction Depot': 'PlanetaryConstructionDepot',
	'Planetary Outpost': 'CraterOutpost',
	'Planetary Port': 'CraterPort',
	Settlement: 'OnFootSettlement',
	'Space Construction Depot': 'SpaceConstructionDepot',
	'Surface Settlement': 'SurfaceStation'
};

/**
 * The system's `id64` read from the raw line: it can exceed 2^53, which `JSON.parse` would round.
 * Spansh writes it as each line's first key.
 */
const SYSTEM_ID64 = /^\{\s*"id64"\s*:\s*(\d+)\s*[,}]/;

/**
 * The records worth storing from one line of a Spansh galaxy dump, or `undefined` when the line
 * isn't a system we store: unpopulated systems have no Powerplay, so nothing in them is kept, and
 * malformed lines are skipped.
 */
export function parseSpanshLine(line: string): Observations | undefined {
	const trimmed = line.trim().replace(/,$/, '');
	const id64 = SYSTEM_ID64.exec(trimmed)?.[1];
	if (id64 === undefined) return undefined;
	const raw = parseJson(trimmed);
	if (!isRecord(raw)) return undefined;

	const system = parseSystem(BigInt(id64), raw);
	if (system === undefined) return undefined;

	const rawStations = [
		...arrayOf(raw.stations),
		...arrayOf(raw.bodies).flatMap((body) => (isRecord(body) ? arrayOf(body.stations) : []))
	];
	const stations: StationObservation[] = [];
	const markets: MarketObservation[] = [];
	for (const rawStation of rawStations) {
		const station = parseStation(system.id64, rawStation);
		if (station === undefined) continue;
		stations.push(station);
		const market = isRecord(rawStation) ? parseMarket(station.id, rawStation.market) : undefined;
		if (market !== undefined) markets.push(market);
	}

	const rings: RingObservation[] = [];
	const hotspots: HotspotObservation[] = [];
	for (const body of arrayOf(raw.bodies)) {
		if (!isRecord(body)) continue;
		for (const rawRing of arrayOf(body.rings)) {
			const parsed = parseRing(system.id64, body, rawRing);
			if (parsed === undefined) continue;
			rings.push(parsed.ring);
			hotspots.push(...parsed.hotspots);
		}
	}
	return { systems: [system], stations, markets, rings, hotspots };
}

function parseSystem(id64: bigint, raw: Record<string, unknown>): SystemObservation | undefined {
	const { name, coords, population } = raw;
	if (typeof name !== 'string' || !isRecord(coords)) return undefined;
	if (typeof population !== 'number' || population <= 0) return undefined;
	const { x, y, z } = coords;
	if (typeof x !== 'number' || typeof y !== 'number' || typeof z !== 'number') return undefined;

	// A populated system Spansh reports no Powerplay State for has no Power present.
	const state = raw.powerState ?? 'Unoccupied';
	if (typeof state !== 'string' || !POWERPLAY_STATES.has(state)) return undefined;
	// A controlled system needs its controller; a Power spelling we don't know would lose it.
	const controllingPower = powerOf(raw.controllingPower);
	if (state !== 'Unoccupied' && controllingPower === undefined) return undefined;

	// The Powerplay fields' own timestamp; `date` also moves with faction updates.
	const timestamps = isRecord(raw.timestamps) ? raw.timestamps : {};
	const observedAt = parseDate(timestamps.powerState ?? raw.date);
	if (observedAt === undefined) return undefined;

	return {
		id64,
		name,
		x,
		y,
		z,
		powerplayState: state as PowerplayState,
		controllingPower: controllingPower ?? null,
		powers: Array.isArray(raw.powers) ? raw.powers.map(powerOf).filter(isDefined) : [],
		stateProgress: numberOrNull(raw.powerStateControlProgress),
		reinforcement: numberOrNull(raw.powerStateReinforcement),
		undermining: numberOrNull(raw.powerStateUndermining),
		conflictProgress: Array.isArray(raw.powerConflictProgress)
			? raw.powerConflictProgress.map(conflictProgressOf).filter(isDefined)
			: [],
		observedAt
	};
}

function parseStation(systemId64: bigint, raw: unknown): StationObservation | undefined {
	if (!isRecord(raw)) return undefined;
	const { id, name, type } = raw;
	if (typeof id !== 'number' || typeof name !== 'string' || typeof type !== 'string') {
		return undefined;
	}
	const observedAt = parseDate(raw.updateTime);
	if (observedAt === undefined) return undefined;
	return {
		id,
		systemId64,
		name,
		type: JOURNAL_STATION_TYPES[type] ?? type,
		landingPad: largestPad(raw.landingPads),
		services: arrayOf(raw.services).filter((s): s is string => typeof s === 'string'),
		distanceToArrivalLs: numberOrNull(raw.distanceToArrival),
		observedAt
	};
}

function parseMarket(stationId: number, raw: unknown): MarketObservation | undefined {
	if (!isRecord(raw)) return undefined;
	const observedAt = parseDate(raw.updateTime);
	if (observedAt === undefined) return undefined;
	const commodities = new Map<string, MarketObservation['commodities'][number]>();
	for (const line of arrayOf(raw.commodities)) {
		if (!isRecord(line)) continue;
		const { symbol, buyPrice, sellPrice, supply, demand } = line;
		if (
			typeof symbol !== 'string' ||
			!isInteger(buyPrice) ||
			!isInteger(sellPrice) ||
			!isInteger(supply) ||
			!isInteger(demand)
		) {
			continue;
		}
		// Lowercased, as the journal's symbols differ only in case between events.
		const commodity = symbol.toLowerCase();
		commodities.set(commodity, { commodity, buyPrice, sellPrice, stock: supply, demand });
	}
	return { stationId, observedAt, commodities: [...commodities.values()] };
}

function isInteger(raw: unknown): raw is number {
	return Number.isInteger(raw);
}

function parseRing(
	systemId64: bigint,
	body: Record<string, unknown>,
	raw: unknown
): { ring: RingObservation; hotspots: HotspotObservation[] } | undefined {
	if (!isRecord(raw)) return undefined;
	const { name, type } = raw;
	if (typeof name !== 'string' || typeof type !== 'string') return undefined;
	const signals = isRecord(raw.signals) ? raw.signals : {};
	// Rings never change; their hotspots are the part worth dating.
	const observedAt = parseDate(signals.updateTime) ?? parseDate(body.updateTime);
	if (observedAt === undefined) return undefined;

	const ring: RingObservation = {
		systemId64,
		name,
		type,
		distanceToArrivalLs: numberOrNull(body.distanceToArrival),
		observedAt
	};
	const counts = isRecord(signals.signals) ? signals.signals : {};
	const hotspots = Object.entries(counts).flatMap(([symbol, count]): HotspotObservation[] =>
		isInteger(count) && count > 0
			? [{ systemId64, ringName: name, commodity: symbol.toLowerCase(), count, observedAt }]
			: []
	);
	return { ring, hotspots };
}

function largestPad(raw: unknown): StationObservation['landingPad'] {
	if (!isRecord(raw)) return null;
	if (isPositive(raw.large)) return 'L';
	if (isPositive(raw.medium)) return 'M';
	if (isPositive(raw.small)) return 'S';
	return null;
}

function isPositive(raw: unknown): boolean {
	return typeof raw === 'number' && raw > 0;
}

function conflictProgressOf(raw: unknown): ConflictProgress | undefined {
	if (!isRecord(raw) || typeof raw.progress !== 'number') return undefined;
	const power = powerOf(raw.power);
	return power === undefined ? undefined : { power, progress: raw.progress };
}

function powerOf(raw: unknown): Power | undefined {
	return typeof raw === 'string' ? normalisePower(raw) : undefined;
}

/** One malformed line shouldn't abort a multi-gigabyte import, so it's skipped like any other. */
function parseJson(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}

function parseDate(raw: unknown): Date | undefined {
	if (typeof raw !== 'string') return undefined;
	const date = new Date(raw);
	return Number.isNaN(date.getTime()) ? undefined : date;
}

function numberOrNull(raw: unknown): number | null {
	return typeof raw === 'number' ? raw : null;
}

function arrayOf(raw: unknown): unknown[] {
	return Array.isArray(raw) ? raw : [];
}

function isRecord(raw: unknown): raw is Record<string, unknown> {
	return typeof raw === 'object' && raw !== null && !Array.isArray(raw);
}

function isDefined<T>(value: T | undefined): value is T {
	return value !== undefined;
}
