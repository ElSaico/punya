import { describe, expect, it } from 'vitest';
import { siteEligibility, type Power, type PowerplaySystem, type SiteActivity } from './index.ts';
import { system } from './test-systems.ts';

const pledged: Power = 'Denton Patreus';

const acquisition: Partial<PowerplaySystem> = { supportedBy: [pledged] };
const contested: Partial<PowerplaySystem> = {
	supportedBy: [pledged, 'Aisling Duval'],
	conflictProgress: [
		{ power: pledged, progress: 0.4 },
		{ power: 'Aisling Duval', progress: 0.5 }
	]
};
const friendly: Partial<PowerplaySystem> = { state: 'Fortified', controllingPower: pledged };
const capital: Partial<PowerplaySystem> = { ...friendly, name: 'Eotienses', state: 'Stronghold' };
const unfriendly: Partial<PowerplaySystem> = { state: 'Exploited', controllingPower: 'Yuri Grom' };
const delaine: Partial<PowerplaySystem> = {
	state: 'Exploited',
	controllingPower: 'Archon Delaine'
};
const carrier = { strongholdCarrier: true };

describe('siteEligibility', () => {
	it.each<[SiteActivity, string, Partial<PowerplaySystem>, ReturnType<typeof siteEligibility>]>([
		// Bounty Hunting
		[
			'bounty-hunting',
			'system a Supporting System covers',
			acquisition,
			{ operation: 'Acquisition', confidence: 'high', contested: false }
		],
		[
			'bounty-hunting',
			'Friendly System',
			friendly,
			{ operation: 'Reinforcement', confidence: 'high', contested: false }
		],
		['bounty-hunting', 'Unfriendly System', unfriendly, undefined],
		[
			'bounty-hunting',
			'Archon Delaine’s system (a Vulnerability)',
			delaine,
			{ operation: 'Undermining', confidence: 'high', contested: false }
		],
		[
			'bounty-hunting',
			'Archon Delaine’s system with a Stronghold Carrier',
			{ ...delaine, ...carrier },
			{ operation: 'Undermining', confidence: 'high', contested: false }
		],
		['bounty-hunting', 'system out of range', {}, undefined],
		['bounty-hunting', 'Pledged Power’s Capital', capital, undefined],
		// Holoscreen Hacking
		[
			'holoscreen-hacking',
			'system a Supporting System covers',
			acquisition,
			{ operation: 'Acquisition', confidence: 'high', contested: false }
		],
		[
			'holoscreen-hacking',
			'Friendly System',
			friendly,
			{ operation: 'Reinforcement', confidence: 'high', contested: false }
		],
		[
			'holoscreen-hacking',
			'Unfriendly System',
			unfriendly,
			{ operation: 'Undermining', confidence: 'high', contested: false }
		],
		[
			'holoscreen-hacking',
			'Unfriendly System with a Stronghold Carrier',
			{ ...unfriendly, ...carrier },
			{ operation: 'Undermining', confidence: 'high', contested: false }
		],
		[
			'holoscreen-hacking',
			'rival Capital',
			{ name: 'Clayakarma', state: 'Stronghold', controllingPower: 'Yuri Grom' },
			undefined
		],
		[
			'holoscreen-hacking',
			'Contested System',
			contested,
			{ operation: 'Acquisition', confidence: 'high', contested: true }
		],
		// Megaship Scanning
		[
			'megaship-scanning',
			'system a Supporting System covers',
			acquisition,
			{ operation: 'Acquisition', confidence: 'high', contested: false }
		],
		[
			'megaship-scanning',
			'Friendly System',
			friendly,
			{ operation: 'Reinforcement', confidence: 'high', contested: false }
		],
		[
			'megaship-scanning',
			'Unfriendly System',
			unfriendly,
			{ operation: 'Undermining', confidence: 'high', contested: false }
		],
		[
			'megaship-scanning',
			'Unfriendly System with a Stronghold Carrier',
			{ ...unfriendly, ...carrier },
			undefined
		],
		['megaship-scanning', 'Pledged Power’s Capital', capital, undefined]
	])('%s in a %s', (activity, _, overrides, expected) => {
		expect(siteEligibility(activity, system(overrides), pledged)).toEqual(expected);
	});

	it('Commanders pledged to Archon Delaine cannot undermine with Bounty Hunting', () => {
		expect(siteEligibility('bounty-hunting', system(unfriendly), 'Archon Delaine')).toBeUndefined();
	});
});
