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

/** An Activity's place in one Operation: the Powers that prefer it there, and how surely. */
interface OperationEntry {
	preferredBy: readonly Power[];
	/** Powers the forum post marks as divergent (`‡`): a Preferred Activity at low confidence. */
	lowConfidence?: readonly Power[];
}

/**
 * Each Operation's Activities, with the Powers that prefer them, copied from the forum post. The
 * post's `†` (replaced Escape Pods as a Preferred Activity) marks a normal entry.
 */
const ACTIVITIES_BY_OPERATION: Readonly<
	Record<Operation, Partial<Record<Activity, OperationEntry>>>
> = {
	Acquisition: {
		'bounty-hunting': {
			preferredBy: ['Arissa Lavigny-Duval', 'Yuri Grom', 'Denton Patreus', 'Jerome Archer']
		},
		'holoscreen-hacking': {
			preferredBy: [
				'Aisling Duval',
				'Arissa Lavigny-Duval',
				'Nakato Kaine',
				'Jerome Archer',
				'Li Yong-Rui',
				'Felicia Winters'
			]
		},
		'power-kills': { preferredBy: [] },
		'retrieve-specific-goods': { preferredBy: ['Archon Delaine'] },
		'megaship-scanning': { preferredBy: ['Yuri Grom', 'Pranav Antal', 'Jerome Archer'] },
		trade: {
			preferredBy: [
				'Arissa Lavigny-Duval',
				'Edmund Mahon',
				'Denton Patreus',
				'Li Yong-Rui',
				'Zemina Torval'
			]
		},
		mining: { preferredBy: ['Edmund Mahon', 'Felicia Winters', 'Nakato Kaine', 'Zemina Torval'] },
		'rare-goods': {
			preferredBy: [
				'Edmund Mahon',
				'Aisling Duval',
				'Denton Patreus',
				'Li Yong-Rui',
				'Pranav Antal'
			]
		},
		'transfer-classified-data': { preferredBy: ['Yuri Grom', 'Jerome Archer', 'Archon Delaine'] },
		'transfer-association-data': {
			preferredBy: ['Aisling Duval', 'Arissa Lavigny-Duval', 'Li Yong-Rui', 'Archon Delaine']
		},
		'transfer-research-data': {
			preferredBy: ['Edmund Mahon', 'Yuri Grom', 'Pranav Antal', 'Denton Patreus', 'Zemina Torval']
		},
		'power-commodities': { preferredBy: POWERS },
		'upload-malware': { preferredBy: ['Archon Delaine'] },
		// Contested System only
		'aid-missions': { preferredBy: ['Nakato Kaine', 'Felicia Winters'] },
		'flood-markets': { preferredBy: [] },
		'scan-ships-and-wakes': { preferredBy: ['Yuri Grom'] }
	},
	Reinforcement: {
		'bounty-hunting': {
			preferredBy: ['Arissa Lavigny-Duval', 'Yuri Grom', 'Denton Patreus', 'Jerome Archer']
		},
		'aid-missions': {
			preferredBy: ['Edmund Mahon', 'Pranav Antal', 'Nakato Kaine', 'Felicia Winters'],
			lowConfidence: ['Aisling Duval']
		},
		'biological-samples': {
			preferredBy: ['Pranav Antal', 'Li Yong-Rui'],
			lowConfidence: ['Edmund Mahon']
		},
		'cartography-data': {
			preferredBy: [
				'Edmund Mahon',
				'Aisling Duval',
				'Pranav Antal',
				'Nakato Kaine',
				'Li Yong-Rui',
				'Zemina Torval'
			]
		},
		salvage: {
			preferredBy: [
				'Edmund Mahon',
				'Yuri Grom',
				'Pranav Antal',
				'Denton Patreus',
				'Jerome Archer',
				'Archon Delaine',
				'Felicia Winters',
				'Zemina Torval',
				'Nakato Kaine'
			]
		},
		'holoscreen-hacking': { preferredBy: ['Aisling Duval', 'Denton Patreus', 'Jerome Archer'] },
		'power-kills': {
			preferredBy: [
				'Arissa Lavigny-Duval',
				'Yuri Grom',
				'Denton Patreus',
				'Jerome Archer',
				'Archon Delaine'
			]
		},
		'reboot-missions': { preferredBy: [] },
		'megaship-scanning': {
			preferredBy: ['Arissa Lavigny-Duval', 'Archon Delaine', 'Zemina Torval']
		},
		'scan-ships-and-wakes': {
			preferredBy: [
				'Arissa Lavigny-Duval',
				'Yuri Grom',
				'Pranav Antal',
				'Denton Patreus',
				'Nakato Kaine',
				'Jerome Archer',
				'Archon Delaine',
				'Felicia Winters'
			]
		},
		trade: { preferredBy: ['Edmund Mahon', 'Aisling Duval', 'Li Yong-Rui', 'Zemina Torval'] },
		mining: { preferredBy: ['Zemina Torval', 'Edmund Mahon', 'Felicia Winters'] },
		'rare-goods': { preferredBy: ['Li Yong-Rui', 'Archon Delaine'] },
		'transfer-classified-data': { preferredBy: ['Nakato Kaine'] },
		'transfer-association-data': { preferredBy: ['Yuri Grom', 'Li Yong-Rui'] },
		'power-commodities': { preferredBy: POWERS }
	},
	Undermining: {
		'commit-crimes': {
			preferredBy: ['Yuri Grom', 'Li Yong-Rui', 'Archon Delaine'],
			lowConfidence: ['Jerome Archer']
		},
		'aid-missions': { preferredBy: ['Edmund Mahon', 'Felicia Winters', 'Nakato Kaine'] },
		'flood-markets': {
			preferredBy: ['Aisling Duval', 'Zemina Torval'],
			lowConfidence: ['Li Yong-Rui']
		},
		salvage: {
			preferredBy: [
				'Pranav Antal',
				'Felicia Winters',
				'Nakato Kaine',
				'Aisling Duval',
				'Edmund Mahon'
			]
		},
		'holoscreen-hacking': {
			preferredBy: ['Arissa Lavigny-Duval', 'Jerome Archer', 'Li Yong-Rui'],
			lowConfidence: ['Aisling Duval']
		},
		'power-kills': {
			preferredBy: ['Arissa Lavigny-Duval', 'Yuri Grom', 'Denton Patreus', 'Jerome Archer'],
			lowConfidence: ['Archon Delaine']
		},
		'retrieve-specific-goods': { preferredBy: ['Archon Delaine'] },
		'megaship-scanning': {
			preferredBy: ['Yuri Grom', 'Denton Patreus', 'Jerome Archer', 'Felicia Winters']
		},
		mining: { preferredBy: [] },
		'transfer-classified-data': {
			preferredBy: ['Arissa Lavigny-Duval', 'Denton Patreus', 'Felicia Winters', 'Yuri Grom']
		},
		'transfer-association-data': {
			preferredBy: [
				'Edmund Mahon',
				'Aisling Duval',
				'Pranav Antal',
				'Nakato Kaine',
				'Li Yong-Rui',
				'Zemina Torval'
			]
		},
		'transfer-research-data': {
			preferredBy: [
				'Arissa Lavigny-Duval',
				'Pranav Antal',
				'Nakato Kaine',
				'Li Yong-Rui',
				'Zemina Torval'
			],
			lowConfidence: ['Edmund Mahon']
		},
		'power-commodities': { preferredBy: POWERS },
		'upload-malware': {
			preferredBy: [
				'Pranav Antal',
				'Denton Patreus',
				'Jerome Archer',
				'Archon Delaine',
				'Zemina Torval'
			],
			lowConfidence: ['Yuri Grom']
		}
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

function preferences({ preferredBy, lowConfidence = [] }: OperationEntry): Map<Power, Confidence> {
	return new Map<Power, Confidence>([
		...preferredBy.map((power) => [power, 'high'] as const),
		...lowConfidence.map((power) => [power, 'low'] as const)
	]);
}

const PREFERENCES = new Map(
	Object.entries(ACTIVITIES_BY_OPERATION).flatMap(([operation, activities]) =>
		Object.entries(activities).map(
			([activity, entry]) => [`${operation}/${activity}`, preferences(entry)] as const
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
