import type { Activity, Confidence } from './activities.ts';
import type { Operation } from './system.ts';

/** What one unit of an Activity is, for its Merit Rate. */
export type MeritUnit =
	| 'ton'
	| 'hack'
	| 'scan'
	| 'ship-scan'
	| 'million-credits-bounties'
	| 'million-credits-profit'
	| 'million-credits-sold'
	| 'million-credits-donated'
	| 'million-credits-data';

/** One row of the merit formula table. */
export interface MeritFormula {
	activity: Activity;
	operation: Operation;
	/** Control Points one unit earns, before any bonus, penalty or rounding. */
	baseControlPoints: number;
	unit: MeritUnit;
	source: string;
	confidence: Confidence;
	/** When the value was taken from its source (ISO date). */
	date: string;
	/** How the value was derived, where it isn't read straight off the source. */
	note?: string;
}

/** The SOTL reference card: the merit and Control Point model, and its worked examples. */
export const REFERENCE_CARD = 'https://heatmap.sotl.org.uk/powers/refcard';
const WIKI = 'https://elite-dangerous.fandom.com/wiki/Merits';
const MINING_FORUM_THREAD =
	'https://forums.frontier.co.uk/threads/elite-dangerous-powerplay-2-0-update.630423/page-53';

// The wiki lists observed Merits, not Control Points. Each value here reverses that: divide by 4,
// by the tester's Preferred Activity bonus, and by the Operation's general merit modifier. Undermining
// observations hide unknown penalties, so their base values are lower bounds.
const WIKI_DERIVED = 'Derived from Merits observed in game; see the source';
const SAME_AS_ACQUISITION = 'No observation for this Operation; assumes the Acquisition value';

const VERSION_DATE = '2026-12-01';

const formula = (
	activity: Activity,
	operation: Operation,
	baseControlPoints: number,
	unit: MeritUnit,
	source: string,
	confidence: Confidence,
	note?: string
): MeritFormula => ({
	activity,
	operation,
	baseControlPoints,
	unit,
	source,
	confidence,
	date: VERSION_DATE,
	...(note === undefined ? {} : { note })
});

/** The versioned merit formula table. Bump `version` whenever a value changes. */
export const MERIT_FORMULAS = {
	version: VERSION_DATE,
	entries: [
		// Power Commodities: every Power prefers them, so the observed 1.5 Merits/t is 0.25 × 1.5 × 4.
		formula('power-commodities', 'Acquisition', 0.25, 'ton', WIKI, 'high', WIKI_DERIVED),
		formula('power-commodities', 'Reinforcement', 0.38, 'ton', WIKI, 'low', WIKI_DERIVED),
		formula('power-commodities', 'Undermining', 4.35, 'ton', WIKI, 'low', WIKI_DERIVED),
		// Trade: 1 Merit per 50k Cr of profit, observed by an Aisling Duval commander (Preferred).
		formula('trade', 'Acquisition', 5, 'million-credits-profit', WIKI, 'low', SAME_AS_ACQUISITION),
		formula('trade', 'Reinforcement', 5, 'million-credits-profit', WIKI, 'low', WIKI_DERIVED),
		// Mining: Merits follow the sale value, about 0.75 per 1k Cr reinforcing and 0.55 undermining.
		formula(
			'mining',
			'Acquisition',
			288,
			'million-credits-sold',
			MINING_FORUM_THREAD,
			'low',
			'No observation for Acquisition; assumes the Reinforcement value'
		),
		formula(
			'mining',
			'Reinforcement',
			288,
			'million-credits-sold',
			MINING_FORUM_THREAD,
			'low',
			WIKI_DERIVED
		),
		formula(
			'mining',
			'Undermining',
			120,
			'million-credits-sold',
			MINING_FORUM_THREAD,
			'low',
			WIKI_DERIVED
		),
		// Bounty Hunting: about 1 Merit per 15,620 Cr of bounties.
		formula(
			'bounty-hunting',
			'Acquisition',
			16,
			'million-credits-bounties',
			WIKI,
			'low',
			WIKI_DERIVED
		),
		formula(
			'bounty-hunting',
			'Reinforcement',
			16,
			'million-credits-bounties',
			WIKI,
			'low',
			SAME_AS_ACQUISITION
		),
		formula(
			'bounty-hunting',
			'Undermining',
			16,
			'million-credits-bounties',
			WIKI,
			'low',
			SAME_AS_ACQUISITION
		),
		// Holoscreen Hacking: 21 Merits per hack acquiring or restoring, 14 undermining.
		formula('holoscreen-hacking', 'Acquisition', 5.25, 'hack', WIKI, 'high', WIKI_DERIVED),
		formula('holoscreen-hacking', 'Reinforcement', 8, 'hack', WIKI, 'high', WIKI_DERIVED),
		formula('holoscreen-hacking', 'Undermining', 3, 'hack', WIKI, 'low', WIKI_DERIVED),
		// Megaship Scanning: 225 Merits per datalink scan acquiring, 157 undermining.
		formula('megaship-scanning', 'Acquisition', 56.25, 'scan', WIKI, 'high', WIKI_DERIVED),
		formula('megaship-scanning', 'Reinforcement', 56.25, 'scan', WIKI, 'low', SAME_AS_ACQUISITION),
		formula('megaship-scanning', 'Undermining', 34, 'scan', WIKI, 'low', WIKI_DERIVED),
		// Outside v1, kept for the reference card's worked examples and the exploration exchange rate.
		formula('scan-ships-and-wakes', 'Reinforcement', 3, 'ship-scan', REFERENCE_CARD, 'high'),
		formula('aid-missions', 'Undermining', 27, 'million-credits-donated', REFERENCE_CARD, 'high'),
		// About 1 Merit per 33,260 Cr of cartography data (a Li Yong-Rui tester, Preferred), at 6 Merits
		// per Control Point.
		formula(
			'cartography-data',
			'Reinforcement',
			5.1,
			'million-credits-data',
			WIKI,
			'low',
			WIKI_DERIVED
		)
	] as readonly MeritFormula[]
} as const;

const BY_KEY = new Map(
	MERIT_FORMULAS.entries.map((entry) => [`${entry.operation}/${entry.activity}`, entry] as const)
);

export function meritFormula(activity: Activity, operation: Operation): MeritFormula | undefined {
	return BY_KEY.get(`${operation}/${activity}`);
}
