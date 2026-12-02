// How the game names a Stronghold Carrier. It has no station type or signal type of its own (the
// journal types it as a dockable megaship among signals, and as a planetary port when docked), so
// its name is the only mark. The game writes the name in the client's language. See
// docs/adr/0003-stronghold-carrier-presence-from-eddn.md.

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

/** Our station type for a Stronghold Carrier, which isn't one of the journal's `StationType`s. */
export const STRONGHOLD_CARRIER_STATION_TYPE = 'StrongholdCarrier';

/** Whether a station or signal with this name is a Stronghold Carrier. */
export function isStrongholdCarrierName(name: string): boolean {
	const key = name.trim().toLowerCase();
	return LOCALISED_NAMES.has(key) || key.startsWith(NAME_KEY);
}
