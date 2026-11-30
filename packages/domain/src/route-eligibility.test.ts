import { describe, expect, it } from 'vitest';
import {
	routeEligibility,
	type Eligibility,
	type Operation,
	type Power,
	type PowerplaySystem,
	type RouteActivity,
	type RouteCandidate
} from './index.ts';
import { system } from './test-systems.ts';

const pledged: Power = 'Edmund Mahon';

const target = system({ name: 'Target', supportedBy: [pledged] });
const contestedWithTorval = system({
	name: 'Target',
	supportedBy: [pledged, 'Zemina Torval'],
	conflictProgress: [
		{ power: pledged, progress: 0.35 },
		{ power: 'Zemina Torval', progress: 0.6 }
	]
});
const contestedWithGrom = system({
	...contestedWithTorval,
	conflictProgress: [
		{ power: pledged, progress: 0.35 },
		{ power: 'Yuri Grom', progress: 0.6 }
	]
});
const fortified = system({ name: 'Fortified', state: 'Fortified', controllingPower: pledged });
const stronghold = system({ name: 'Stronghold', state: 'Stronghold', controllingPower: pledged });
const capital = system({ name: 'Gateway', state: 'Stronghold', controllingPower: pledged });
const exploited = system({ name: 'Exploited', state: 'Exploited', controllingPower: pledged });
const friendlyTarget = system({ name: 'Friendly', state: 'Fortified', controllingPower: pledged });
const unfriendly = system({
	name: 'Unfriendly',
	state: 'Fortified',
	controllingPower: 'Yuri Grom'
});
const unfriendlyCarrier = system({ ...unfriendly, strongholdCarrier: true });
const elsewhere = system({ name: 'Elsewhere' });

function route(
	origin: PowerplaySystem,
	destination: PowerplaySystem,
	distanceLy = 10,
	profitRatio?: number
): RouteCandidate {
	return { origin, destination, distanceLy, ...(profitRatio === undefined ? {} : { profitRatio }) };
}

const high = (operation: Operation, contested = false): Eligibility => ({
	operation,
	confidence: 'high',
	contested
});
const low = (operation: Operation, contested = false): Eligibility => ({
	operation,
	confidence: 'low',
	contested
});

describe('routeEligibility', () => {
	it.each<[RouteActivity, string, RouteCandidate, ReturnType<typeof routeEligibility>]>([
		// Power Commodities
		[
			'power-commodities',
			'Acquisition from a Supporting System',
			route(fortified, target, 20),
			high('Acquisition')
		],
		[
			'power-commodities',
			'Acquisition from a Fortified system out of range',
			route(fortified, target, 25),
			undefined
		],
		[
			'power-commodities',
			'Acquisition from a Stronghold 30 ly away',
			route(stronghold, target, 30),
			high('Acquisition')
		],
		[
			'power-commodities',
			'Acquisition from an Exploited system',
			route(exploited, target, 5),
			undefined
		],
		[
			'power-commodities',
			'Reinforcement from a Friendly Stronghold',
			route(stronghold, friendlyTarget, 80),
			high('Reinforcement')
		],
		[
			'power-commodities',
			'Reinforcement from the Capital',
			route(capital, friendlyTarget, 80),
			high('Reinforcement')
		],
		[
			'power-commodities',
			'Reinforcement from a Fortified system',
			route(fortified, friendlyTarget),
			undefined
		],
		[
			'power-commodities',
			'Reinforcement within the same Stronghold',
			route(stronghold, stronghold, 0),
			undefined
		],
		['power-commodities', 'Reinforcement of the Capital', route(stronghold, capital), undefined],
		[
			'power-commodities',
			'Undermining from a Friendly Stronghold',
			route(stronghold, unfriendly, 90),
			high('Undermining')
		],
		[
			'power-commodities',
			'Undermining from a Fortified system',
			route(fortified, unfriendly),
			undefined
		],
		[
			'power-commodities',
			'Undermining a system with a Stronghold Carrier',
			route(stronghold, unfriendlyCarrier),
			undefined
		],
		// Trade
		[
			'trade',
			'Acquisition bought in a Supporting System',
			route(fortified, target, 10, 0.4),
			low('Acquisition')
		],
		['trade', 'Acquisition below 40% profit', route(fortified, target, 10, 0.39), undefined],
		[
			'trade',
			'Acquisition bought outside a Supporting System',
			route(elsewhere, target, 10, 0.5),
			undefined
		],
		[
			'trade',
			'Reinforcement bought anywhere',
			route(elsewhere, friendlyTarget, 10, 0.5),
			high('Reinforcement')
		],
		['trade', 'Reinforcement without a known profit', route(elsewhere, friendlyTarget), undefined],
		['trade', 'sold in an Unfriendly System', route(stronghold, unfriendly, 10, 0.9), undefined],
		// Mining
		[
			'mining',
			'Acquisition mined in a Supporting System',
			route(fortified, target, 15),
			low('Acquisition')
		],
		[
			'mining',
			'Acquisition mined in the Unoccupied system itself',
			route(target, target, 0),
			undefined
		],
		[
			'mining',
			'Reinforcement mined in the same Friendly System',
			route(friendlyTarget, friendlyTarget, 0),
			low('Reinforcement')
		],
		[
			'mining',
			'Reinforcement mined in another Friendly System',
			route(stronghold, friendlyTarget),
			undefined
		],
		[
			'mining',
			'Undermining mined in the same Unfriendly System',
			route(unfriendly, unfriendly, 0),
			low('Undermining')
		],
		['mining', 'Undermining mined elsewhere', route(stronghold, unfriendly), undefined],
		[
			'mining',
			'Undermining with a Stronghold Carrier',
			route(unfriendlyCarrier, unfriendlyCarrier, 0),
			undefined
		],
		// Contested Systems
		[
			'power-commodities',
			'Acquisition in a Contested System',
			route(fortified, contestedWithTorval),
			high('Acquisition', true)
		],
		[
			'mining',
			'Acquisition in a Contested System mined in a Supporting System',
			route(fortified, contestedWithTorval),
			low('Acquisition', true)
		],
		[
			'mining',
			'Acquisition in a Contested System mined on site, as Zemina Torval is vulnerable to Mining',
			route(contestedWithTorval, contestedWithTorval, 0),
			low('Acquisition', true)
		],
		[
			'mining',
			'Acquisition in a Contested System mined on site, with no rival vulnerable to Mining',
			route(contestedWithGrom, contestedWithGrom, 0),
			undefined
		]
	])('%s: %s', (activity, _, candidate, expected) => {
		expect(routeEligibility(activity, candidate, pledged)).toEqual(expected);
	});
});
