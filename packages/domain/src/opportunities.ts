import {
	powerCommodity,
	ROUTE_ACTIVITIES,
	weakerConfidence,
	type Confidence,
	type RouteActivity,
	type SiteActivity,
	type V1Activity
} from './activities.ts';
import { cycleStart } from './cycle.ts';
import { routeEligibility, siteEligibility, type Eligibility } from './eligibility.ts';
import type { MeritUnit } from './merit-formulas.ts';
import { uplinks } from './megaships.ts';
import { estimateMerits, type MeritRange } from './merits.ts';
import type { Power } from './powers.ts';
import type { Operation, PowerplaySystem } from './system.ts';

/** When each input behind a candidate was last observed in game (ISO timestamps), keyed by input. */
export type ObservedAt = Readonly<Record<string, string>>;

/** A place the API returned for a Site Activity: a station, megaship or signal. */
export interface SiteOpportunityCandidate {
	name: string;
	system: PowerplaySystem;
	/** Distance from the Reference System. */
	distanceLy: number;
	observedAt: ObservedAt;
}

/** One end of a Route: a station or ring, its system, and its distance from the Reference System. */
export interface RouteEnd {
	name: string;
	system: PowerplaySystem;
	distanceLy: number;
}

/** A pairing the API returned for a Route Activity. */
export interface RouteOpportunityCandidate {
	/** Where the commander collects, buys or mines. */
	origin: RouteEnd;
	/** Where the commander delivers or sells. */
	destination: RouteEnd;
	/** Distance between the origin and destination systems. */
	distanceLy: number;
	/** Trade only: sale price over purchase price, minus one. */
	profitRatio?: number;
	/** Trade: profit per ton. Mining: sale price per ton. Needed to estimate either. */
	creditsPerTon?: number;
	observedAt: ObservedAt;
}

export interface ShipProfile {
	landingPad: 'S' | 'M' | 'L';
	cargoCapacity: number;
	jumpRangeLy: number;
}

/** Everything about the commander that frames a search. */
export interface CommanderContext {
	pledgedPower: Power;
	rank?: number;
	shipProfile: ShipProfile;
	/** Units the commander plans (tons, hacks, scans…). Routes default to the ship's cargo capacity. */
	quantity?: number;
	/** Keep only Opportunities for this Operation. */
	operation?: Operation;
	now: Date;
	/** The current Cycle's observed start, when it differs from the schedule. */
	cycleStart?: Date;
}

export interface InputAge {
	input: string;
	observedAt: string;
	ageMs: number;
	/** Observed before the current Cycle began, so per-Cycle totals may have reset since. */
	previousCycle: boolean;
}

/** The Data Age of an Opportunity: that of its oldest input, with every input's age. */
export interface DataAge extends Omit<InputAge, 'input'> {
	inputs: InputAge[];
}

export type OpportunityNote =
	| { kind: 'power-commodity'; commodity: string }
	| { kind: 'cargo-vanishes-at-tick' }
	| { kind: 'no-fleet-carrier-storage' }
	| { kind: 'holoscreen-action'; action: 'hack' | 'restore' }
	| { kind: 'needs-recon-limpet' }
	| { kind: 'hacking-hurts-reputation' }
	/** Each of the megaship's Uplinks pays once per Cycle; scans reset at the weekly tick. */
	| { kind: 'uplink-once-per-cycle'; uplinks: number };

export interface Opportunity<Candidate> {
	candidate: Candidate;
	operation: Operation;
	/** Acquisition in a Contested System; the candidate's system carries every Power's progress. */
	contested: boolean;
	meritRate: MeritRange;
	/** Routes count Merits per ton; Sites per the formula's unit. */
	rateUnit: MeritUnit;
	/**
	 * Set when a quantity was entered or, for Routes, prefilled from the Ship Profile. Megaships
	 * always have one: a visit that scans each of their Uplinks once.
	 */
	meritProjection?: MeritRange;
	confidence: Confidence;
	sources: string[];
	/** Jumps from the Reference System to the Site or the Route's origin. */
	jumps: number;
	/** Routes only: jumps from origin to destination. */
	routeJumps?: number;
	dataAge: DataAge;
	notes: OpportunityNote[];
}

export type SiteOpportunity = Opportunity<SiteOpportunityCandidate>;
export type RouteOpportunity = Opportunity<RouteOpportunityCandidate>;

/** Merit formulas for Trade and Mining count millions of credits; Routes show Merits per ton. */
const CREDIT_PRICED: readonly RouteActivity[] = ['trade', 'mining'];

/**
 * Turns the API's raw candidates for one Activity into ranked Opportunities: drops those that earn
 * the Pledged Power nothing, estimates each one's Merits, and sorts by Merit Projection when there is
 * one, otherwise by Merit Rate, nearest first on a tie.
 */
export function rankOpportunities(
	activity: SiteActivity,
	candidates: readonly SiteOpportunityCandidate[],
	context: CommanderContext
): SiteOpportunity[];
export function rankOpportunities(
	activity: RouteActivity,
	candidates: readonly RouteOpportunityCandidate[],
	context: CommanderContext
): RouteOpportunity[];
export function rankOpportunities(
	activity: V1Activity,
	candidates: readonly (SiteOpportunityCandidate | RouteOpportunityCandidate)[],
	context: CommanderContext
): Opportunity<SiteOpportunityCandidate | RouteOpportunityCandidate>[] {
	const opportunities = isRouteActivity(activity)
		? (candidates as readonly RouteOpportunityCandidate[]).map((candidate) =>
				routeOpportunity(activity, candidate, context)
			)
		: (candidates as readonly SiteOpportunityCandidate[]).map((candidate) =>
				siteOpportunity(activity, candidate, context)
			);
	return opportunities
		.filter((opportunity) => opportunity !== undefined)
		.sort((a, b) => sortKey(b) - sortKey(a) || nearest(a) - nearest(b));
}

function siteOpportunity(
	activity: SiteActivity,
	candidate: SiteOpportunityCandidate,
	context: CommanderContext
): SiteOpportunity | undefined {
	const eligibility = siteEligibility(activity, candidate.system, context.pledgedPower);
	if (!wanted(eligibility, context)) return undefined;
	// A megaship is scanned once per visit, Uplink by Uplink, whatever quantity was entered.
	const megashipUplinks = activity === 'megaship-scanning' ? uplinks(candidate.name) : undefined;
	const estimate = estimateMerits({
		activity,
		operation: eligibility.operation,
		pledgedPower: context.pledgedPower,
		system: candidate.system,
		...optional('rank', context.rank),
		...optional('quantity', megashipUplinks ?? context.quantity)
	});
	if (estimate === undefined) return undefined;
	return {
		candidate,
		operation: eligibility.operation,
		contested: eligibility.contested,
		meritRate: estimate.rate,
		rateUnit: estimate.formula.unit,
		...optional('meritProjection', estimate.projection),
		confidence: weakerConfidence(estimate.confidence, eligibility.confidence),
		sources: estimate.sources,
		jumps: jumps(candidate.distanceLy, context.shipProfile),
		dataAge: dataAge(candidate.observedAt, context),
		notes: siteNotes(activity, eligibility.operation, megashipUplinks)
	};
}

function routeOpportunity(
	activity: RouteActivity,
	candidate: RouteOpportunityCandidate,
	context: CommanderContext
): RouteOpportunity | undefined {
	const eligibility = routeEligibility(
		activity,
		{
			origin: candidate.origin.system,
			destination: candidate.destination.system,
			distanceLy: candidate.distanceLy,
			...optional('profitRatio', candidate.profitRatio)
		},
		context.pledgedPower
	);
	if (!wanted(eligibility, context)) return undefined;

	// Convert tons to the formula's unit: millions of credits for Trade and Mining.
	let unitsPerTon = 1;
	if (CREDIT_PRICED.includes(activity)) {
		if (candidate.creditsPerTon === undefined) return undefined;
		unitsPerTon = candidate.creditsPerTon / 1_000_000;
	}
	const tons = context.quantity ?? context.shipProfile.cargoCapacity;
	const estimate = estimateMerits({
		activity,
		operation: eligibility.operation,
		pledgedPower: context.pledgedPower,
		system: candidate.destination.system,
		...optional('rank', context.rank),
		quantity: tons * unitsPerTon
	});
	if (estimate === undefined) return undefined;
	return {
		candidate,
		operation: eligibility.operation,
		contested: eligibility.contested,
		meritRate: { min: estimate.rate.min * unitsPerTon, max: estimate.rate.max * unitsPerTon },
		rateUnit: 'ton',
		...optional('meritProjection', estimate.projection),
		confidence: weakerConfidence(estimate.confidence, eligibility.confidence),
		sources: estimate.sources,
		jumps: jumps(candidate.origin.distanceLy, context.shipProfile),
		routeJumps: jumps(candidate.distanceLy, context.shipProfile),
		dataAge: dataAge(candidate.observedAt, context),
		notes: routeNotes(activity, eligibility.operation, context.pledgedPower)
	};
}

function wanted(
	eligibility: Eligibility | undefined,
	context: CommanderContext
): eligibility is Eligibility {
	if (eligibility === undefined) return false;
	return context.operation === undefined || context.operation === eligibility.operation;
}

function siteNotes(
	activity: SiteActivity,
	operation: Operation,
	megashipUplinks: number | undefined
): OpportunityNote[] {
	switch (activity) {
		case 'holoscreen-hacking':
			return [
				{ kind: 'holoscreen-action', action: operation === 'Reinforcement' ? 'restore' : 'hack' },
				{ kind: 'needs-recon-limpet' },
				{ kind: 'hacking-hurts-reputation' }
			];
		case 'megaship-scanning':
			return megashipUplinks === undefined
				? []
				: [{ kind: 'uplink-once-per-cycle', uplinks: megashipUplinks }];
		case 'bounty-hunting':
			return [];
	}
}

function routeNotes(
	activity: RouteActivity,
	operation: Operation,
	pledgedPower: Power
): OpportunityNote[] {
	switch (activity) {
		case 'power-commodities':
			return [
				{ kind: 'power-commodity', commodity: powerCommodity(pledgedPower, operation) },
				{ kind: 'cargo-vanishes-at-tick' }
			];
		case 'trade':
			return [{ kind: 'no-fleet-carrier-storage' }];
		case 'mining':
			return [];
	}
}

function dataAge(observedAt: ObservedAt, context: CommanderContext): DataAge {
	const start = (context.cycleStart ?? cycleStart(context.now)).getTime();
	const inputs = Object.entries(observedAt).map(([input, at]): InputAge => {
		const time = Date.parse(at);
		return {
			input,
			observedAt: at,
			ageMs: context.now.getTime() - time,
			previousCycle: time < start
		};
	});
	const oldest = inputs.reduce<InputAge | undefined>(
		(worst, input) => (worst === undefined || input.ageMs > worst.ageMs ? input : worst),
		undefined
	);
	if (oldest === undefined) throw new Error('A candidate needs at least one observed input');
	const { observedAt: at, ageMs, previousCycle } = oldest;
	return { observedAt: at, ageMs, previousCycle, inputs };
}

function jumps(distanceLy: number, ship: ShipProfile): number {
	return Math.ceil(distanceLy / ship.jumpRangeLy);
}

function sortKey(opportunity: Opportunity<unknown>): number {
	const { min, max } = opportunity.meritProjection ?? opportunity.meritRate;
	return (min + max) / 2;
}

function nearest(opportunity: Opportunity<SiteOpportunityCandidate | RouteOpportunityCandidate>) {
	const { candidate } = opportunity;
	return 'origin' in candidate ? candidate.origin.distanceLy : candidate.distanceLy;
}

function isRouteActivity(activity: V1Activity): activity is RouteActivity {
	return (ROUTE_ACTIVITIES as readonly V1Activity[]).includes(activity);
}

/** `{ [key]: value }`, or nothing when `value` is undefined, for exact optional properties. */
function optional<K extends string, V>(key: K, value: V | undefined): { [P in K]?: V } {
	return value === undefined ? {} : ({ [key]: value } as { [P in K]: V });
}
