import { describe, expect, it } from 'vitest';
import {
	rankOpportunities,
	type CommanderContext,
	type Operation,
	type PowerplaySystem,
	type SiteOpportunityCandidate
} from './index.ts';
import { system } from './test-systems.ts';

const context: CommanderContext = {
	pledgedPower: 'Denton Patreus',
	shipProfile: { landingPad: 'L', cargoCapacity: 200, jumpRangeLy: 15 },
	now: new Date('2026-12-01T12:00:00Z')
};

const fresh = { system: '2026-12-01T11:00:00Z' };

const site = (
	name: string,
	overrides: Partial<PowerplaySystem>,
	distanceLy = 10
): SiteOpportunityCandidate => ({
	name,
	system: system({ name: `${name} system`, ...overrides }),
	distanceLy,
	observedAt: fresh
});

const acquisition = site('Acquisition megaship', { supportedBy: ['Denton Patreus'] }, 10);
const undermining = site(
	'Undermining megaship',
	{ state: 'Exploited', controllingPower: 'Yuri Grom' },
	5
);
const reinforcement = site(
	'Reinforcement megaship',
	{ state: 'Fortified', controllingPower: 'Denton Patreus', stateProgress: 0.5 },
	20
);
const capital = site('Capital megaship', {
	name: 'Eotienses',
	state: 'Stronghold',
	controllingPower: 'Denton Patreus'
});
const megaships = [reinforcement, capital, undermining, acquisition];

describe('rankOpportunities for Site Activities', () => {
	it('ranks the eligible Sites by Merit Rate, best first, never offering a Capital', () => {
		const ranked = rankOpportunities('megaship-scanning', megaships, context);
		expect(ranked.map(({ candidate, operation }) => [candidate.name, operation])).toEqual([
			['Acquisition megaship', 'Acquisition'],
			['Undermining megaship', 'Undermining'],
			['Reinforcement megaship', 'Reinforcement']
		]);
	});

	it('gives each Opportunity its Merit Rate per scan, and a Merit Projection for a quantity', () => {
		const [best, undermined] = rankOpportunities('megaship-scanning', megaships, {
			...context,
			quantity: 2
		});
		expect(best).toMatchObject({
			meritRate: { min: 228, max: 228 },
			rateUnit: 'scan',
			meritProjection: { min: 456, max: 456 },
			confidence: 'high'
		});
		// Undermining spans the unknown system penalties; Patreus prefers it.
		expect(undermined).toMatchObject({
			meritProjection: { min: 240, max: 470 },
			confidence: 'low'
		});
	});

	it('has no Merit Projection without a quantity, since a Site has no cargo to prefill from', () => {
		const [best] = rankOpportunities('megaship-scanning', megaships, context);
		expect(best?.meritProjection).toBeUndefined();
	});

	it.each<Operation>(['Acquisition', 'Reinforcement', 'Undermining'])(
		'keeps only %s when filtered by Operation',
		(operation) => {
			const ranked = rankOpportunities('megaship-scanning', megaships, { ...context, operation });
			expect(ranked.map((opportunity) => opportunity.operation)).toEqual([operation]);
		}
	);

	it('estimates jumps from the active Ship Profile’s jump range', () => {
		const ranked = rankOpportunities('megaship-scanning', megaships, context);
		expect(ranked.map(({ jumps }) => jumps)).toEqual([1, 1, 2]);
	});

	it('flags Acquisition in a Contested System', () => {
		const contested = site('Contested megaship', {
			supportedBy: ['Denton Patreus', 'Yuri Grom'],
			conflictProgress: [
				{ power: 'Denton Patreus', progress: 0.4 },
				{ power: 'Yuri Grom', progress: 0.6 }
			]
		});
		const [opportunity] = rankOpportunities('megaship-scanning', [contested], context);
		expect(opportunity).toMatchObject({ operation: 'Acquisition', contested: true });
	});

	it('gives the Data Age of the oldest input, marking inputs from the previous Cycle', () => {
		const candidate = {
			...acquisition,
			observedAt: { system: '2026-11-30T12:00:00Z', signal: '2026-11-20T12:00:00Z' }
		};
		const [opportunity] = rankOpportunities('megaship-scanning', [candidate], context);
		expect(opportunity?.dataAge).toEqual({
			observedAt: '2026-11-20T12:00:00Z',
			ageMs: 11 * 24 * 60 * 60 * 1000,
			previousCycle: true,
			inputs: [
				{
					input: 'system',
					observedAt: '2026-11-30T12:00:00Z',
					ageMs: 24 * 60 * 60 * 1000,
					previousCycle: false
				},
				{
					input: 'signal',
					observedAt: '2026-11-20T12:00:00Z',
					ageMs: 11 * 24 * 60 * 60 * 1000,
					previousCycle: true
				}
			]
		});
	});

	it('uses an observed Cycle start over the schedule', () => {
		const candidate = { ...acquisition, observedAt: { system: '2026-11-26T08:00:00Z' } };
		const [opportunity] = rankOpportunities('megaship-scanning', [candidate], {
			...context,
			cycleStart: new Date('2026-11-26T09:00:00Z')
		});
		expect(opportunity?.dataAge.previousCycle).toBe(true);
	});

	it('reminds a megaship scanner that each megaship scans once per fortnight', () => {
		const [opportunity] = rankOpportunities('megaship-scanning', [acquisition], context);
		expect(opportunity?.notes).toEqual([{ kind: 'megaship-once-per-fortnight' }]);
	});

	it.each<[string, SiteOpportunityCandidate, 'hack' | 'restore']>([
		['hack in an Acquisition target', acquisition, 'hack'],
		['restore in a Friendly System', reinforcement, 'restore'],
		['hack in an Unfriendly System', undermining, 'hack']
	])('tells a holoscreen hacker to %s', (_, candidate, action) => {
		const [opportunity] = rankOpportunities('holoscreen-hacking', [candidate], context);
		expect(opportunity?.notes).toEqual([
			{ kind: 'holoscreen-action', action },
			{ kind: 'needs-recon-limpet' },
			{ kind: 'hacking-hurts-reputation' }
		]);
	});
});
