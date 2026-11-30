import { describe, expect, it } from 'vitest';
import { isContested, isSupportingSystem, type PowerplaySystem } from './index.ts';
import { system } from './test-systems.ts';

describe('Supporting System', () => {
	it.each<[string, Partial<PowerplaySystem>, number, boolean]>([
		[
			'a Fortified system covers 20 ly',
			{ state: 'Fortified', controllingPower: 'Felicia Winters' },
			20,
			true
		],
		[
			'a Fortified system does not cover 20.1 ly',
			{ state: 'Fortified', controllingPower: 'Felicia Winters' },
			20.1,
			false
		],
		[
			'a Stronghold covers 30 ly',
			{ state: 'Stronghold', controllingPower: 'Felicia Winters' },
			30,
			true
		],
		[
			'a Stronghold does not cover 30.1 ly',
			{ state: 'Stronghold', controllingPower: 'Felicia Winters' },
			30.1,
			false
		],
		[
			'an Exploited system never supports',
			{ state: 'Exploited', controllingPower: 'Felicia Winters' },
			1,
			false
		],
		[
			'a rival’s Stronghold does not support the Pledged Power',
			{ state: 'Stronghold', controllingPower: 'Edmund Mahon' },
			1,
			false
		]
	])('%s', (_, overrides, distanceLy, expected) => {
		expect(isSupportingSystem(system(overrides), distanceLy, 'Felicia Winters')).toBe(expected);
	});
});

describe('Contested System', () => {
	it.each<[string, Partial<PowerplaySystem>, boolean]>([
		[
			'two Powers past the conflict threshold make it Contested',
			{
				conflictProgress: [
					{ power: 'Yuri Grom', progress: 0.3 },
					{ power: 'Pranav Antal', progress: 0.8 }
				]
			},
			true
		],
		[
			'one Power past the threshold is not Contested',
			{
				conflictProgress: [
					{ power: 'Yuri Grom', progress: 0.29 },
					{ power: 'Pranav Antal', progress: 0.8 }
				]
			},
			false
		],
		['no progress is not Contested', {}, false],
		[
			'a controlled system is never Contested',
			{
				state: 'Exploited',
				controllingPower: 'Yuri Grom',
				conflictProgress: [
					{ power: 'Yuri Grom', progress: 0.5 },
					{ power: 'Pranav Antal', progress: 0.5 }
				]
			},
			false
		]
	])('%s', (_, overrides, expected) => {
		expect(isContested(system(overrides))).toBe(expected);
	});
});
