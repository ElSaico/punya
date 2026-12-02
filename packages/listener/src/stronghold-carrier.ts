// How the game names a Stronghold Carrier, and how a batch of FSS signals tells whether one is in
// a system. It has no station type or signal type of its own (the journal types it as a dockable
// megaship among signals, and as a planetary port when docked), so its name is the only mark. The
// game writes the name in the client's language. See
// docs/adr/0003-stronghold-carrier-presence-from-eddn.md.
import type { StrongholdCarrierObservation } from '@punya/db';

const LOCALISED_NAMES: ReadonlySet<string> = new Set(
	[
		'Stronghold Carrier',
		'Hochburg-Carrier',
		'Porte-vaisseaux de forteresse',
		'Portanaves bastión',
		'Transportadora da potência',
		'Носитель-база'
	].map((name) => name.toLowerCase())
);

/** The name's localisation key, which some clients write in place of the name. */
const NAME_KEY = '$shipname_strongholdcarrier';

/** Whether a station or signal with this name is a Stronghold Carrier. */
export function isStrongholdCarrierName(name: string): boolean {
	const key = name.trim().toLowerCase();
	return LOCALISED_NAMES.has(key) || key.startsWith(NAME_KEY);
}

/** One FSS signal as EDDN carries it. */
export type FssSignal = Readonly<Record<string, unknown>>;

/**
 * What a batch of signals tells of a Stronghold Carrier: present when one is among them, absent
 * when they are the system's arrival list and it isn't, and nothing otherwise.
 */
export function strongholdCarrierAmong(
	systemId64: bigint,
	observedAt: Date,
	signals: readonly FssSignal[]
): StrongholdCarrierObservation | undefined {
	const present = signals.some(
		(s) => typeof s.SignalName === 'string' && isStrongholdCarrierName(s.SignalName)
	);
	if (present || isArrivalList(signals)) return { systemId64, present, observedAt };
	return undefined;
}

/**
 * Whether a batch of signals is the list the game gives on arrival, which names everything in the
 * system: it holds the nav beacon and at least one permanent station. A signal scanned on its own,
 * or a fleet carrier jumping in, comes alone.
 */
export function isArrivalList(signals: readonly FssSignal[]): boolean {
	const types = signals.map((s) => s.SignalType);
	return (
		types.includes('NavBeacon') && types.some((t) => typeof t === 'string' && isPermanentStation(t))
	);
}

/** Signal types of stations that stay put: starports and outposts, not carriers or megaships. */
function isPermanentStation(signalType: string): boolean {
	return (
		signalType === 'Outpost' ||
		(signalType.startsWith('Station') && signalType !== 'StationMegaShip')
	);
}
