import { describe, expect, it } from 'vitest';
import {
	rankOpportunities,
	type CommanderContext,
	type PowerplaySystem,
	type RouteEnd,
	type RouteOpportunityCandidate
} from './index.ts';
import { system } from './test-systems.ts';

const context: CommanderContext = {
	pledgedPower: 'Denton Patreus',
	shipProfile: { landingPad: 'L', cargoCapacity: 200, jumpRangeLy: 15 },
	now: new Date('2026-12-01T12:00:00Z')
};

const end = (name: string, overrides: Partial<PowerplaySystem>, distanceLy: number): RouteEnd => ({
	name,
	system: system({ name: `${name} system`, ...overrides }),
	distanceLy
});

const observedAt = { origin: '2026-12-01T10:00:00Z', destination: '2026-12-01T11:00:00Z' };

const fortified = end(
	'Fortified port',
	{ state: 'Fortified', controllingPower: 'Denton Patreus' },
	30
);
const acquisitionTarget = end('Target port', { supportedBy: ['Denton Patreus'] }, 40);
const friendly = end(
	'Friendly port',
	{ state: 'Fortified', controllingPower: 'Denton Patreus', stateProgress: 0.5 },
	10
);
const anywhere = end('Market', {}, 5);
const unfriendly = (name: string) =>
	end(name, { name: 'Grom system', state: 'Exploited', controllingPower: 'Yuri Grom' }, 12);

describe('rankOpportunities for Route Activities', () => {
	describe('Power Commodities', () => {
		const acquisition: RouteOpportunityCandidate = {
			origin: fortified,
			destination: acquisitionTarget,
			distanceLy: 15,
			observedAt
		};

		it('projects the ship’s cargo, spanning the whole allowance when rank is unset', () => {
			const [opportunity] = rankOpportunities('power-commodities', [acquisition], context);
			expect(opportunity).toMatchObject({
				operation: 'Acquisition',
				meritRate: { min: 1.5, max: 1.5 },
				rateUnit: 'ton',
				meritProjection: { min: 24, max: 300 },
				jumps: 2,
				routeJumps: 1
			});
		});

		it('caps the projection at the rank’s allowance', () => {
			const [opportunity] = rankOpportunities('power-commodities', [acquisition], {
				...context,
				rank: 100
			});
			expect(opportunity?.meritProjection).toEqual({ min: 300, max: 300 });
		});

		it('names the commodity to collect and warns that undelivered cargo vanishes at the tick', () => {
			const [opportunity] = rankOpportunities('power-commodities', [acquisition], context);
			expect(opportunity?.notes).toEqual([
				{ kind: 'power-commodity', commodity: 'Marked Military Arms' },
				{ kind: 'cargo-vanishes-at-tick' }
			]);
		});

		it('drops a Route whose origin isn’t a Supporting System', () => {
			const tooFar = { ...acquisition, distanceLy: 25 };
			expect(rankOpportunities('power-commodities', [tooFar], context)).toEqual([]);
		});
	});

	describe('Trade', () => {
		const reinforcement: RouteOpportunityCandidate = {
			origin: anywhere,
			destination: friendly,
			distanceLy: 8,
			profitRatio: 0.5,
			creditsPerTon: 20_000,
			observedAt
		};

		it('estimates Merits per ton from the profit per ton', () => {
			// 200 t × 20,000 Cr = 4M Cr of profit: 20 Control Points, × 4 × (0.45 to 0.95).
			const [opportunity] = rankOpportunities('trade', [reinforcement], context);
			expect(opportunity?.meritProjection).toEqual({ min: 36, max: 76 });
			expect(opportunity?.meritRate.min).toBeCloseTo(0.18);
			expect(opportunity?.meritRate.max).toBeCloseTo(0.38);
			expect(opportunity?.rateUnit).toBe('ton');
		});

		it('warns not to store the goods on a fleet carrier', () => {
			const [opportunity] = rankOpportunities('trade', [reinforcement], context);
			expect(opportunity?.notes).toEqual([{ kind: 'no-fleet-carrier-storage' }]);
		});

		it('drops a Route under 40% profit', () => {
			const candidate = { ...reinforcement, profitRatio: 0.3 };
			expect(rankOpportunities('trade', [candidate], context)).toEqual([]);
		});

		it('drops a Route without a profit per ton', () => {
			const candidate: RouteOpportunityCandidate = {
				origin: reinforcement.origin,
				destination: reinforcement.destination,
				distanceLy: reinforcement.distanceLy,
				profitRatio: 0.5,
				observedAt
			};
			expect(rankOpportunities('trade', [candidate], context)).toEqual([]);
		});
	});

	describe('Mining', () => {
		it('estimates Undermining from the sale value at low confidence, mined in the same system', () => {
			const route: RouteOpportunityCandidate = {
				origin: unfriendly('Ring'),
				destination: unfriendly('Station'),
				distanceLy: 0,
				creditsPerTon: 500_000,
				observedAt
			};
			// 100 t × 500,000 Cr = 50M Cr sold: 6,000 Control Points, −50% to 0%, × 4 × 1.15.
			const [opportunity] = rankOpportunities('mining', [route], { ...context, quantity: 100 });
			expect(opportunity).toMatchObject({
				operation: 'Undermining',
				meritProjection: { min: 13_800, max: 27_600 },
				confidence: 'low'
			});
		});
	});

	it('ranks by Merit Projection, best first', () => {
		const small = {
			origin: anywhere,
			destination: friendly,
			distanceLy: 8,
			profitRatio: 0.5,
			observedAt
		};
		const ranked = rankOpportunities(
			'trade',
			[
				{ ...small, creditsPerTon: 10_000 },
				{ ...small, creditsPerTon: 30_000 },
				{ ...small, creditsPerTon: 20_000 }
			],
			context
		);
		expect(ranked.map(({ candidate }) => candidate.creditsPerTon)).toEqual([
			30_000, 20_000, 10_000
		]);
	});
});
