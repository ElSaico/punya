/** The twelve Powers, by canonical name. */
export const POWERS = [
	'Aisling Duval',
	'Archon Delaine',
	'Arissa Lavigny-Duval',
	'Denton Patreus',
	'Edmund Mahon',
	'Felicia Winters',
	'Jerome Archer',
	'Li Yong-Rui',
	'Nakato Kaine',
	'Pranav Antal',
	'Yuri Grom',
	'Zemina Torval'
] as const;

export type Power = (typeof POWERS)[number];

/** Spellings seen in Spansh dumps and the journal that differ from the canonical name. */
const ALIASES: Readonly<Record<string, Power>> = {
	'a. lavigny-duval': 'Arissa Lavigny-Duval'
};

const BY_KEY = new Map<string, Power>([
	...POWERS.map((power) => [power.toLowerCase(), power] as const),
	...Object.entries(ALIASES)
]);

/** Maps a Power name from Spansh, EDDN or a URL to its canonical name, or `undefined` if it isn't a Power. */
export function normalisePower(raw: string): Power | undefined {
	return BY_KEY.get(raw.trim().toLowerCase());
}

/**
 * Each Power's Capital: a permanent Stronghold that is never a Reinforcement or Undermining target.
 * Not in the forum post; checked against the community wiki's Powerplay page (2026-11-30).
 */
export const CAPITALS: Readonly<Record<Power, string>> = {
	'Aisling Duval': 'Cubeo',
	'Archon Delaine': 'Harma',
	'Arissa Lavigny-Duval': 'Kamadhenu',
	'Denton Patreus': 'Eotienses',
	'Edmund Mahon': 'Gateway',
	'Felicia Winters': 'Rhea',
	'Jerome Archer': 'Nanomam',
	'Li Yong-Rui': 'Lembava',
	'Nakato Kaine': 'Tionisla',
	'Pranav Antal': 'Polevnic',
	'Yuri Grom': 'Clayakarma',
	'Zemina Torval': 'Synteini'
};

const CAPITAL_NAMES = new Set(Object.values(CAPITALS).map((name) => name.toLowerCase()));

export function isCapital(systemName: string): boolean {
	return CAPITAL_NAMES.has(systemName.trim().toLowerCase());
}
