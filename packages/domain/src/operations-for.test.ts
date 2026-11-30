import { describe, expect, it } from 'vitest';
import { operationsFor, type Operation, type Power, type V1Activity } from './index.ts';

describe('operationsFor', () => {
	it.each<[V1Activity, Power, Operation[]]>([
		['power-commodities', 'Nakato Kaine', ['Acquisition', 'Reinforcement', 'Undermining']],
		['trade', 'Nakato Kaine', ['Acquisition', 'Reinforcement']],
		['mining', 'Nakato Kaine', ['Acquisition', 'Reinforcement', 'Undermining']],
		['bounty-hunting', 'Nakato Kaine', ['Acquisition', 'Reinforcement', 'Undermining']],
		['bounty-hunting', 'Archon Delaine', ['Acquisition', 'Reinforcement']],
		['holoscreen-hacking', 'Nakato Kaine', ['Acquisition', 'Reinforcement', 'Undermining']],
		['megaship-scanning', 'Nakato Kaine', ['Acquisition', 'Reinforcement', 'Undermining']]
	])('%s serves %s in %j', (activity, power, expected) => {
		expect(operationsFor(activity, power)).toEqual(expected);
	});
});
