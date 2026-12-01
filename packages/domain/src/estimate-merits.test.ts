import { describe, expect, it } from 'vitest';
import { estimateMerits, type MeritEstimateInput, type MeritRange, type Power } from './index.ts';
import { system } from './test-systems.ts';

describe('estimateMerits, the reference card’s worked examples', () => {
	it('gives 26 Merits for a Kaine ship scan under resistance and emergency defence', () => {
		// 3 base Control Points, +50% Preferred Activity rounds up to 5; −35% +30% +35% = +30%.
		const estimate = estimateMerits({
			activity: 'scan-ships-and-wakes',
			operation: 'Reinforcement',
			pledgedPower: 'Nakato Kaine',
			system: system({
				state: 'Fortified',
				controllingPower: 'Nakato Kaine',
				stateProgress: -0.1
			}),
			quantity: 1
		});
		// Resistance is unknown, so it spans −20% to +30%; the card's case is the top of the range.
		expect(estimate?.projection).toEqual({ min: 16, max: 26 });
	});

	it('rounds each ship scan on its own, so ten scans earn ten times one', () => {
		const estimate = estimateMerits({
			activity: 'scan-ships-and-wakes',
			operation: 'Reinforcement',
			pledgedPower: 'Nakato Kaine',
			system: system({ state: 'Fortified', controllingPower: 'Nakato Kaine', stateProgress: -0.1 }),
			quantity: 10
		});
		expect(estimate?.rate).toEqual({ min: 16, max: 26 });
		expect(estimate?.projection).toEqual({ min: 160, max: 260 });
	});

	it('gives 64 Merits for an Antal 1M Cr Undermining donation at −50% penalties', () => {
		// 27 base Control Points, −50% rounds up to 14; +15% General Undermining.
		const estimate = estimateMerits({
			activity: 'aid-missions',
			operation: 'Undermining',
			pledgedPower: 'Pranav Antal',
			system: system({ state: 'Fortified', controllingPower: 'Yuri Grom' }),
			quantity: 1
		});
		// System penalties are unknown, so they span −50% to 0%; the card's case is the bottom.
		expect(estimate?.projection).toEqual({ min: 64, max: 124 });
	});
});

const friendly = (power: Power, stateProgress?: number) =>
	system({
		state: 'Fortified',
		controllingPower: power,
		...(stateProgress === undefined ? {} : { stateProgress })
	});

describe('estimateMerits', () => {
	it.each<[string, MeritEstimateInput, MeritRange | undefined]>([
		[
			'Acquisition has no modifiers',
			{
				activity: 'holoscreen-hacking',
				operation: 'Acquisition',
				pledgedPower: 'Denton Patreus',
				quantity: 4
			},
			{ min: 96, max: 96 }
		],
		[
			'a Preferred Activity adds 50% then rounds up',
			{
				activity: 'holoscreen-hacking',
				operation: 'Acquisition',
				pledgedPower: 'Jerome Archer',
				quantity: 4
			},
			{ min: 128, max: 128 }
		],
		[
			'Overkill past the next threshold',
			{
				activity: 'megaship-scanning',
				operation: 'Reinforcement',
				pledgedPower: 'Denton Patreus',
				system: friendly('Denton Patreus', 1.2),
				quantity: 1
			},
			{ min: 57, max: 171 }
		],
		[
			'unknown control progress spans Overkill to Emergency Defence',
			{
				activity: 'megaship-scanning',
				operation: 'Reinforcement',
				pledgedPower: 'Denton Patreus',
				system: friendly('Denton Patreus'),
				quantity: 1
			},
			{ min: 57, max: 296 }
		],
		[
			'a Stronghold Carrier nullifies the Undermining it blocks',
			{
				activity: 'megaship-scanning',
				operation: 'Undermining',
				pledgedPower: 'Denton Patreus',
				system: system({
					state: 'Stronghold',
					controllingPower: 'Yuri Grom',
					strongholdCarrier: true
				}),
				quantity: 1
			},
			{ min: 0, max: 0 }
		],
		[
			'unset rank spans the whole power commodity allowance',
			{
				activity: 'power-commodities',
				operation: 'Acquisition',
				pledgedPower: 'Denton Patreus',
				quantity: 100
			},
			{ min: 24, max: 152 }
		],
		[
			'rank 12 caps power commodities at 60 per 30 minutes',
			{
				activity: 'power-commodities',
				operation: 'Acquisition',
				pledgedPower: 'Denton Patreus',
				rank: 12,
				quantity: 100
			},
			{ min: 92, max: 92 }
		],
		[
			'exploration data pays 6 Merits per Control Point',
			{
				activity: 'cartography-data',
				operation: 'Reinforcement',
				pledgedPower: 'Li Yong-Rui',
				system: friendly('Li Yong-Rui', 0.5),
				quantity: 1
			},
			{ min: 22, max: 46 }
		]
	])('projects %s', (_, input, projection) => {
		expect(estimateMerits(input)?.projection).toEqual(projection);
	});

	it('gives the Merit Rate per unit before rounding', () => {
		const estimate = estimateMerits({
			activity: 'power-commodities',
			operation: 'Acquisition',
			pledgedPower: 'Denton Patreus'
		});
		expect(estimate?.rate).toEqual({ min: 1.5, max: 1.5 });
		expect(estimate?.projection).toBeUndefined();
	});

	it('is low confidence when an interpolated allowance caps the projection', () => {
		const input = {
			activity: 'power-commodities',
			operation: 'Acquisition',
			pledgedPower: 'Denton Patreus',
			quantity: 100
		} as const;
		expect(estimateMerits({ ...input, rank: 12 })?.confidence).toBe('low');
		expect(estimateMerits({ ...input, rank: 100 })?.confidence).toBe('high');
	});

	it('names the formula’s source, the reference card and, when Preferred, the forum post', () => {
		const input = { activity: 'holoscreen-hacking', operation: 'Acquisition' } as const;
		expect(estimateMerits({ ...input, pledgedPower: 'Denton Patreus' })?.sources).toEqual([
			'https://elite-dangerous.fandom.com/wiki/Merits',
			'https://heatmap.sotl.org.uk/powers/refcard'
		]);
		expect(estimateMerits({ ...input, pledgedPower: 'Jerome Archer' })?.sources).toContain(
			'https://forums.frontier.co.uk/threads/powerplay-2-0-activities.629227/post-10469729'
		);
	});

	it('has no estimate for an Activity without a formula', () => {
		expect(
			estimateMerits({
				activity: 'salvage',
				operation: 'Reinforcement',
				pledgedPower: 'Denton Patreus'
			})
		).toBeUndefined();
	});
});
