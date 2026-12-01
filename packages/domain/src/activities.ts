import { POWERS, type Power } from './powers.ts';
import type { Operation } from './system.ts';

/**
 * Every Activity in the pinned Frontier forum post "Powerplay 2.0 Activities"
 * (https://forums.frontier.co.uk/threads/powerplay-2-0-activities.629227/post-10469729).
 * Only the v1 Activities have eligibility rules; the rest exist so the reference tables are complete.
 */
export const ACTIVITY_NAMES = {
	'power-commodities': 'Power Commodities',
	trade: 'Trade',
	mining: 'Mining',
	'bounty-hunting': 'Bounty Hunting',
	'holoscreen-hacking': 'Holoscreen Hacking',
	'megaship-scanning': 'Megaship Scanning',
	'aid-missions': 'Aid and Humanitarian Missions',
	'biological-samples': 'Biological Research Samples',
	'cartography-data': 'Cartography Data',
	'commit-crimes': 'Commit Crimes',
	'flood-markets': 'Flood Markets',
	'power-kills': 'Power Kills',
	'rare-goods': 'Rare Goods',
	'reboot-missions': 'Reboot Missions',
	'retrieve-specific-goods': 'Retrieve Specific Goods',
	salvage: 'Salvage',
	'scan-ships-and-wakes': 'Scan Ships and Wakes',
	'transfer-association-data': 'Transfer Power Association and Political Data',
	'transfer-classified-data': 'Transfer Power Classified Data',
	'transfer-research-data': 'Transfer Power Research and Industrial Data',
	'upload-malware': 'Upload Powerplay Malware'
} as const;

export type Activity = keyof typeof ACTIVITY_NAMES;

export const SITE_ACTIVITIES = [
	'bounty-hunting',
	'holoscreen-hacking',
	'megaship-scanning'
] as const;
export const ROUTE_ACTIVITIES = ['power-commodities', 'trade', 'mining'] as const;
export const V1_ACTIVITIES = [...ROUTE_ACTIVITIES, ...SITE_ACTIVITIES] as const;

export type SiteActivity = (typeof SITE_ACTIVITIES)[number];
export type RouteActivity = (typeof ROUTE_ACTIVITIES)[number];
export type V1Activity = (typeof V1_ACTIVITIES)[number];

export type Confidence = 'high' | 'low';

/** The weaker of two Confidences: an estimate is only as firm as its shakiest input. */
export function weakerConfidence(a: Confidence, b: Confidence): Confidence {
	return a === 'low' || b === 'low' ? 'low' : 'high';
}

/** The forum post's abbreviations for each Power. */
const ABBREVIATIONS: Readonly<Record<string, Power>> = {
	A: 'Aisling Duval',
	ALD: 'Arissa Lavigny-Duval',
	D: 'Archon Delaine',
	DP: 'Denton Patreus',
	EM: 'Edmund Mahon',
	FW: 'Felicia Winters',
	JA: 'Jerome Archer',
	LYR: 'Li Yong-Rui',
	NK: 'Nakato Kaine',
	PA: 'Pranav Antal',
	YG: 'Yuri Grom',
	ZT: 'Zemina Torval'
};

/**
 * Each Operation's Activities, with the Powers that prefer them, copied from the forum post.
 * `‡` marks an entry the post flags as divergent (low confidence); `ALL` means every Power.
 * The post's `†` (replaced Escape Pods as a Preferred Activity) is a normal entry.
 */
const ACTIVITIES_BY_OPERATION: Readonly<Record<Operation, Partial<Record<Activity, string>>>> = {
	Acquisition: {
		'bounty-hunting': 'ALD YG DP JA',
		'holoscreen-hacking': 'A ALD NK JA LYR FW',
		'power-kills': '',
		'retrieve-specific-goods': 'D',
		'megaship-scanning': 'YG PA JA',
		trade: 'ALD EM DP LYR ZT',
		mining: 'EM FW NK ZT',
		'rare-goods': 'EM A DP LYR PA',
		'transfer-classified-data': 'YG JA D',
		'transfer-association-data': 'A ALD LYR D',
		'transfer-research-data': 'EM YG PA DP ZT',
		'power-commodities': 'ALL',
		'upload-malware': 'D',
		// Contested System only
		'aid-missions': 'NK FW',
		'flood-markets': '',
		'scan-ships-and-wakes': 'YG'
	},
	Reinforcement: {
		'bounty-hunting': 'ALD YG DP JA',
		'aid-missions': 'EM A‡ PA NK FW',
		'biological-samples': 'EM‡ PA LYR',
		'cartography-data': 'EM A PA NK LYR ZT',
		salvage: 'EM YG PA DP JA D FW ZT NK',
		'holoscreen-hacking': 'A DP JA',
		'power-kills': 'ALD YG DP JA D',
		'reboot-missions': '',
		'megaship-scanning': 'ALD D ZT',
		'scan-ships-and-wakes': 'ALD YG PA DP NK JA D FW',
		trade: 'EM A LYR ZT',
		mining: 'ZT EM FW',
		'rare-goods': 'LYR D',
		'transfer-classified-data': 'NK',
		'transfer-association-data': 'YG LYR',
		'power-commodities': 'ALL'
	},
	Undermining: {
		'commit-crimes': 'YG JA‡ LYR D',
		'aid-missions': 'EM FW NK',
		'flood-markets': 'A ZT LYR‡',
		salvage: 'PA FW NK A EM',
		'holoscreen-hacking': 'A‡ ALD JA LYR',
		'power-kills': 'ALD YG DP JA D‡',
		'retrieve-specific-goods': 'D',
		'megaship-scanning': 'YG DP JA FW',
		mining: '',
		'transfer-classified-data': 'ALD DP FW YG',
		'transfer-association-data': 'EM A PA NK LYR ZT',
		'transfer-research-data': 'ALD PA NK LYR ZT EM‡',
		'power-commodities': 'ALL',
		'upload-malware': 'YG‡ PA DP JA D ZT'
	}
};

/** Activities that count for Acquisition only in a Contested System; out of v1. */
const CONTESTED_ONLY_ACTIVITIES: readonly Activity[] = [
	'aid-missions',
	'flood-markets',
	'scan-ships-and-wakes'
];

/** Each Power's two Vulnerabilities, from the forum post. */
const VULNERABILITIES: Readonly<Record<Power, readonly [Activity, Activity]>> = {
	'Aisling Duval': ['holoscreen-hacking', 'transfer-association-data'],
	'Arissa Lavigny-Duval': ['commit-crimes', 'megaship-scanning'],
	'Archon Delaine': ['bounty-hunting', 'power-kills'],
	'Denton Patreus': ['commit-crimes', 'megaship-scanning'],
	'Felicia Winters': ['retrieve-specific-goods', 'flood-markets'],
	'Edmund Mahon': ['flood-markets', 'holoscreen-hacking'],
	'Jerome Archer': ['commit-crimes', 'retrieve-specific-goods'],
	'Li Yong-Rui': ['upload-malware', 'flood-markets'],
	'Nakato Kaine': ['holoscreen-hacking', 'flood-markets'],
	'Pranav Antal': ['transfer-classified-data', 'flood-markets'],
	'Yuri Grom': ['commit-crimes', 'upload-malware'],
	'Zemina Torval': ['retrieve-specific-goods', 'mining']
};

/** The commodity collected at a Power Contact for each Power and Operation (forum post-10491134). */
const POWER_COMMODITIES: Readonly<Record<Power, Readonly<Record<Operation, string>>>> = {
	'Aisling Duval': {
		Acquisition: 'Aisling Media Material',
		Reinforcement: 'Aisling Sealed Contract',
		Undermining: 'Aisling Programme Material'
	},
	'Archon Delaine': {
		Acquisition: 'Kumo Contraband Packages',
		Reinforcement: 'Unmarked Military Supplies',
		Undermining: 'Marked Slaves'
	},
	'Arissa Lavigny-Duval': {
		Acquisition: 'Lavigny Corruption Reports',
		Reinforcement: 'Lavigny Garrison Supplies',
		Undermining: 'Lavigny Strategic Reports'
	},
	'Denton Patreus': {
		Acquisition: 'Marked Military Arms',
		Reinforcement: 'Patreus Field Supplies',
		Undermining: 'Patreus Garrison Supplies'
	},
	'Edmund Mahon': {
		Acquisition: 'Alliance Trade Agreements',
		Reinforcement: 'Alliance Legislative Contract',
		Undermining: 'Alliance Legislative Records'
	},
	'Felicia Winters': {
		Acquisition: 'Liberal Federal Aid',
		Reinforcement: 'Liberal Federal Packages',
		Undermining: 'Liberal Propaganda'
	},
	'Jerome Archer': {
		Acquisition: "Archer's Restricted Intel",
		Reinforcement: "Archer's Field Supplies",
		Undermining: "Archer's Garrison Supplies"
	},
	'Li Yong-Rui': {
		Acquisition: 'Sirius Franchise Package',
		Reinforcement: 'Sirius Industrial Equipment',
		Undermining: 'Sirius Corporate Contracts'
	},
	'Nakato Kaine': {
		Acquisition: 'Kaine Lobbying Material',
		Reinforcement: 'Kaine Aid Supplies',
		Undermining: 'Kaine Misinformation'
	},
	'Pranav Antal': {
		Acquisition: 'Utopian Publicity',
		Reinforcement: 'Utopian Supplies',
		Undermining: 'Utopian Dissident'
	},
	'Yuri Grom': {
		Acquisition: 'Grom Underground Support',
		Reinforcement: 'Grom Military Supplies',
		Undermining: 'Grom Counter Intelligence'
	},
	'Zemina Torval': {
		Acquisition: 'Torval Trade Agreements',
		Reinforcement: 'Torval Deeds',
		Undermining: 'Torval Political Servants'
	}
};

function parsePreferences(entry: string): Map<Power, Confidence> {
	if (entry === 'ALL') return new Map(POWERS.map((power) => [power, 'high']));
	const preferences = new Map<Power, Confidence>();
	for (const token of entry.split(' ').filter(Boolean)) {
		const divergent = token.endsWith('‡');
		const power = ABBREVIATIONS[token.replace('‡', '')];
		if (power === undefined) throw new Error(`Unknown Power abbreviation: ${token}`);
		preferences.set(power, divergent ? 'low' : 'high');
	}
	return preferences;
}

const PREFERENCES = new Map(
	Object.entries(ACTIVITIES_BY_OPERATION).flatMap(([operation, activities]) =>
		Object.entries(activities).map(
			([activity, entry]) => [`${operation}/${activity}`, parsePreferences(entry)] as const
		)
	)
);

/** Whether `activity` counts for `operation` in any system of that type, before Vulnerabilities. */
export function countsFor(activity: Activity, operation: Operation): boolean {
	if (operation === 'Acquisition' && CONTESTED_ONLY_ACTIVITIES.includes(activity)) return false;
	return PREFERENCES.has(`${operation}/${activity}`);
}

export interface PreferredActivity {
	confidence: Confidence;
}

/** Whether `power` rewards `activity` in `operation` with bonus Merits, or `undefined` if it doesn't. */
export function preferredActivity(
	power: Power,
	activity: Activity,
	operation: Operation
): PreferredActivity | undefined {
	const confidence = PREFERENCES.get(`${operation}/${activity}`)?.get(power);
	return confidence === undefined ? undefined : { confidence };
}

export function vulnerabilities(power: Power): readonly Activity[] {
	return VULNERABILITIES[power];
}

export function isVulnerableTo(power: Power, activity: Activity): boolean {
	return VULNERABILITIES[power].includes(activity);
}

export function powerCommodity(power: Power, operation: Operation): string {
	return POWER_COMMODITIES[power][operation];
}

/**
 * Whether a Stronghold Carrier in a system `controllingPower` holds stops `activity` from Undermining it.
 * Only Holoscreen Hacking, Power Kills, and Bounty Hunting in Archon Delaine's systems still count.
 */
export function strongholdCarrierBlocks(activity: Activity, controllingPower: Power): boolean {
	if (activity === 'holoscreen-hacking' || activity === 'power-kills') return false;
	return !(activity === 'bounty-hunting' && controllingPower === 'Archon Delaine');
}
