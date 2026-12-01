import {
	countsFor,
	strongholdCarrierBlocks,
	isVulnerableTo,
	type Activity,
	type Confidence,
	type RouteActivity,
	type SiteActivity
} from './activities.ts';
import { POWERS, type Power } from './powers.ts';
import {
	contenders,
	isContested,
	isSupportingSystem,
	OPERATIONS,
	resolveOperation,
	type Operation,
	type PowerplaySystem
} from './system.ts';

/** Why an Activity at a Site or Route earns Merits for the Pledged Power. */
export interface Eligibility {
	operation: Operation;
	confidence: Confidence;
	/** Set for Acquisition in a Contested System. */
	contested: boolean;
}

/** A Route's two ends, plus what the Route Activity needs to judge it. */
export interface RouteCandidate {
	/** Where the commander collects, buys or mines. */
	origin: PowerplaySystem;
	/** Where the commander delivers or sells; the system whose Powerplay State sets the Operation. */
	destination: PowerplaySystem;
	/** Distance between the origin and destination systems. */
	distanceLy: number;
	/** Trade only: sale price over purchase price, minus one. */
	profitRatio?: number;
}

/** Trade earns Merits only at this profit or more. */
export const MIN_TRADE_PROFIT = 0.4;

/** Where the Route's origin must be for each Operation, and how sure we are of that rule. */
type OriginRule = (route: RouteCandidate, pledgedPower: Power) => Confidence | undefined;

const sameSystem = (route: RouteCandidate) => route.origin.name === route.destination.name;
const friendlyStronghold = (system: PowerplaySystem, pledgedPower: Power) =>
	system.state === 'Stronghold' && system.controllingPower === pledgedPower;
const supporting = (route: RouteCandidate, pledgedPower: Power) =>
	isSupportingSystem(route.origin, route.distanceLy, pledgedPower);

const ORIGIN_RULES: Readonly<Record<RouteActivity, Partial<Record<Operation, OriginRule>>>> = {
	'power-commodities': {
		Acquisition: (route, power) => (supporting(route, power) ? 'high' : undefined),
		Reinforcement: (route, power) =>
			friendlyStronghold(route.origin, power) && !sameSystem(route) ? 'high' : undefined,
		Undermining: (route, power) => (friendlyStronghold(route.origin, power) ? 'high' : undefined)
	},
	// Acquisition Trade and every Mining origin rule are undocumented, so low confidence.
	trade: {
		Acquisition: (route, power) => (supporting(route, power) ? 'low' : undefined),
		Reinforcement: () => 'high'
	},
	mining: {
		Acquisition: (route, power) => (supporting(route, power) ? 'low' : undefined),
		Reinforcement: (route) => (sameSystem(route) ? 'low' : undefined),
		Undermining: (route) => (sameSystem(route) ? 'low' : undefined)
	}
};

/** Whether a Site Activity in `system` earns Merits for `pledgedPower`, and for which Operation. */
export function siteEligibility(
	activity: SiteActivity,
	system: PowerplaySystem,
	pledgedPower: Power
): Eligibility | undefined {
	const operation = resolveOperation(system, pledgedPower);
	if (operation === undefined) return undefined;
	const confidence = activityConfidence(activity, operation, system, pledgedPower);
	return confidence === undefined ? undefined : eligibility(operation, confidence, system);
}

/** Whether a Route Activity along `route` earns Merits for `pledgedPower`, and for which Operation. */
export function routeEligibility(
	activity: RouteActivity,
	route: RouteCandidate,
	pledgedPower: Power
): Eligibility | undefined {
	const { destination } = route;
	const operation = resolveOperation(destination, pledgedPower);
	if (operation === undefined) return undefined;
	if (activity === 'trade' && (route.profitRatio ?? 0) < MIN_TRADE_PROFIT) return undefined;

	const counts = activityConfidence(activity, operation, destination, pledgedPower);
	if (counts === undefined) return undefined;

	const sourced = originConfidence(activity, operation, route, pledgedPower);
	if (sourced === undefined) return undefined;
	return eligibility(operation, lower(counts, sourced), destination);
}

/** Whether the Route's origin satisfies the Route Activity's rule for `operation`. */
function originConfidence(
	activity: RouteActivity,
	operation: Operation,
	route: RouteCandidate,
	pledgedPower: Power
): Confidence | undefined {
	const rules = ORIGIN_RULES[activity];
	const normal = rules[operation]?.(route, pledgedPower);
	if (normal !== undefined) return normal;
	// A rival's Vulnerability counts as Acquisition in a Contested System, at low confidence. The forum
	// post calls Vulnerabilities "additional undermining activities", so the Undermining origin rule applies.
	const viaRivalVulnerability =
		operation === 'Acquisition' && rivalVulnerable(activity, route.destination, pledgedPower);
	if (!viaRivalVulnerability || rules.Undermining?.(route, pledgedPower) === undefined) {
		return undefined;
	}
	return 'low';
}

/** The Operations `activity` can serve for `pledgedPower` somewhere, such as for the tile board. */
export function operationsFor(activity: Activity, pledgedPower: Power): Operation[] {
	const rivals = (power: Power) => power !== pledgedPower;
	return OPERATIONS.filter(
		(operation) =>
			countsFor(activity, operation) ||
			(operation === 'Undermining' && vulnerablePowers(activity).some(rivals))
	);
}

/**
 * Whether `activity` counts for `operation` in `system` at all, before any origin rule:
 * `high` for a listed Activity or a Vulnerability, `low` for a rival's Vulnerability in a Contested System.
 */
function activityConfidence(
	activity: Activity,
	operation: Operation,
	system: PowerplaySystem,
	pledgedPower: Power
): Confidence | undefined {
	switch (operation) {
		case 'Acquisition':
			if (countsFor(activity, operation)) return 'high';
			return rivalVulnerable(activity, system, pledgedPower) ? 'low' : undefined;
		case 'Reinforcement':
			return countsFor(activity, operation) ? 'high' : undefined;
		case 'Undermining': {
			const target = system.controllingPower;
			if (target === undefined) return undefined;
			const counts = countsFor(activity, operation) || isVulnerableTo(target, activity);
			if (!counts) return undefined;
			if (system.strongholdCarrier && strongholdCarrierBlocks(activity, target)) return undefined;
			return 'high';
		}
	}
}

/** Whether a rival contending for a Contested System is vulnerable to `activity`. */
function rivalVulnerable(
	activity: Activity,
	system: PowerplaySystem,
	pledgedPower: Power
): boolean {
	return (
		isContested(system) &&
		contenders(system).some((power) => power !== pledgedPower && isVulnerableTo(power, activity))
	);
}

function vulnerablePowers(activity: Activity): Power[] {
	return POWERS.filter((power) => isVulnerableTo(power, activity));
}

function lower(a: Confidence, b: Confidence): Confidence {
	return a === 'low' || b === 'low' ? 'low' : 'high';
}

function eligibility(
	operation: Operation,
	confidence: Confidence,
	system: PowerplaySystem
): Eligibility {
	return { operation, confidence, contested: operation === 'Acquisition' && isContested(system) };
}
