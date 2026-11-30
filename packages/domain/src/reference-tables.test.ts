import { describe, expect, it } from 'vitest';
import {
	OPERATIONS,
	POWERS,
	powerCommodity,
	preferredActivity,
	strongholdCarrierBlocks,
	vulnerabilities,
	type Activity,
	type Operation,
	type Power
} from './index.ts';

describe('Preferred Activities', () => {
	it.each<[Power, Activity, Operation, ReturnType<typeof preferredActivity>]>([
		['Arissa Lavigny-Duval', 'trade', 'Acquisition', { confidence: 'high' }],
		['Felicia Winters', 'mining', 'Acquisition', { confidence: 'high' }],
		['Zemina Torval', 'mining', 'Reinforcement', { confidence: 'high' }],
		['Zemina Torval', 'mining', 'Undermining', undefined],
		['Aisling Duval', 'holoscreen-hacking', 'Reinforcement', { confidence: 'high' }],
		['Aisling Duval', 'holoscreen-hacking', 'Undermining', { confidence: 'low' }],
		['Li Yong-Rui', 'holoscreen-hacking', 'Undermining', { confidence: 'high' }],
		['Li Yong-Rui', 'trade', 'Undermining', undefined],
		['Jerome Archer', 'bounty-hunting', 'Reinforcement', { confidence: 'high' }],
		['Pranav Antal', 'bounty-hunting', 'Acquisition', undefined],
		['Archon Delaine', 'megaship-scanning', 'Reinforcement', { confidence: 'high' }],
		['Felicia Winters', 'megaship-scanning', 'Undermining', { confidence: 'high' }],
		['Felicia Winters', 'megaship-scanning', 'Acquisition', undefined],
		['Nakato Kaine', 'aid-missions', 'Acquisition', { confidence: 'high' }],
		['Yuri Grom', 'scan-ships-and-wakes', 'Acquisition', { confidence: 'high' }]
	])('%s, %s in %s', (power, activity, operation, expected) => {
		expect(preferredActivity(power, activity, operation)).toEqual(expected);
	});

	it('Power Commodities are preferred by every Power in every Operation', () => {
		for (const power of POWERS) {
			for (const operation of OPERATIONS) {
				expect(preferredActivity(power, 'power-commodities', operation)).toEqual({
					confidence: 'high'
				});
			}
		}
	});
});

describe('Vulnerabilities', () => {
	it.each<[Power, Activity[]]>([
		['Archon Delaine', ['bounty-hunting', 'power-kills']],
		['Zemina Torval', ['retrieve-specific-goods', 'mining']],
		['Arissa Lavigny-Duval', ['commit-crimes', 'megaship-scanning']],
		['Edmund Mahon', ['flood-markets', 'holoscreen-hacking']]
	])('%s is vulnerable to %j', (power, expected) => {
		expect(vulnerabilities(power)).toEqual(expected);
	});

	it('every Power has two Vulnerabilities', () => {
		for (const power of POWERS) expect(vulnerabilities(power)).toHaveLength(2);
	});
});

describe('power commodities', () => {
	it.each<[Power, Operation, string]>([
		['Arissa Lavigny-Duval', 'Undermining', 'Lavigny Strategic Reports'],
		['Jerome Archer', 'Acquisition', "Archer's Restricted Intel"],
		['Archon Delaine', 'Reinforcement', 'Unmarked Military Supplies'],
		['Zemina Torval', 'Undermining', 'Torval Political Servants']
	])('%s in %s collects %j', (power, operation, commodity) => {
		expect(powerCommodity(power, operation)).toBe(commodity);
	});
});

describe('Stronghold Carriers', () => {
	it.each<[Activity, Power, boolean]>([
		['power-commodities', 'Yuri Grom', true],
		['mining', 'Zemina Torval', true],
		['megaship-scanning', 'Denton Patreus', true],
		['holoscreen-hacking', 'Nakato Kaine', false],
		['power-kills', 'Yuri Grom', false],
		['bounty-hunting', 'Archon Delaine', false],
		['bounty-hunting', 'Yuri Grom', true]
	])('%s against %s blocked: %s', (activity, controllingPower, blocked) => {
		expect(strongholdCarrierBlocks(activity, controllingPower)).toBe(blocked);
	});
});
