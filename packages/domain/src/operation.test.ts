import { describe, expect, it } from 'vitest';
import { resolveOperation, type Power, type PowerplaySystem } from './index.ts';
import { system } from './test-systems.ts';

const pledged: Power = 'Li Yong-Rui';

describe('resolveOperation', () => {
	it.each<[string, Partial<PowerplaySystem>, ReturnType<typeof resolveOperation>]>([
		[
			'an Unoccupied system covered by a Supporting System is Acquisition',
			{ supportedBy: [pledged] },
			'Acquisition'
		],
		[
			'an Unoccupied system covered only by rival Supporting Systems has no Operation',
			{ supportedBy: ['Yuri Grom'] },
			undefined
		],
		['an Unoccupied system out of range has no Operation', {}, undefined],
		[
			'an Exploited Friendly System is Reinforcement',
			{ state: 'Exploited', controllingPower: pledged },
			'Reinforcement'
		],
		[
			'a Fortified Friendly System is Reinforcement',
			{ state: 'Fortified', controllingPower: pledged },
			'Reinforcement'
		],
		[
			'a Stronghold Friendly System is Reinforcement',
			{ state: 'Stronghold', controllingPower: pledged },
			'Reinforcement'
		],
		[
			'an Unfriendly System is Undermining',
			{ state: 'Exploited', controllingPower: 'Zemina Torval' },
			'Undermining'
		],
		[
			'the Pledged Power’s Capital is never a Reinforcement system',
			{ name: 'Lembava', state: 'Stronghold', controllingPower: pledged },
			undefined
		],
		[
			'a rival Capital is never an Undermining system',
			{ name: 'Synteini', state: 'Stronghold', controllingPower: 'Zemina Torval' },
			undefined
		]
	])('%s', (_, overrides, expected) => {
		expect(resolveOperation(system(overrides), pledged)).toBe(expected);
	});
});
