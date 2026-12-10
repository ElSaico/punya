import {
	tradeRoutesWithin,
	type Database,
	type Position,
	type RoutePageEnd,
	type RouteStationRow,
	type TradeRouteRow
} from '@punya/db';
import {
	routeEligibility,
	type Power,
	type RouteActivity,
	type RouteEnd,
	type RouteOpportunityCandidate
} from '@punya/domain';
import {
	isoTimes,
	judgedSystem,
	newestSupport,
	strongholdCarrierInput,
	type JudgedSystem
} from './powerplay-system.ts';

/** At most this many candidates are returned: those with the nearest destinations. */
const CANDIDATE_LIMIT = 500;

/** Destinations read from the database at a time while gathering eligible candidates. */
const PAGE_SIZE = 200;

/** The Route Activities this endpoint finds Routes for so far. */
const SERVED_ROUTE_ACTIVITIES: readonly RouteActivity[] = ['trade'];

export function isServedRouteActivity(activity: string): activity is RouteActivity {
	return (SERVED_ROUTE_ACTIVITIES as readonly string[]).includes(activity);
}

/** A Route the API returns: what the domain ranks, plus what kind of place its origin is and what to carry. */
export interface RouteCandidate extends RouteOpportunityCandidate {
	origin: RouteEnd & { kind: 'station' | 'ring' };
	/** Trade and Mining: the commodity to buy or mine and sell. */
	commodity?: string;
}

export interface RouteSearch {
	activity: RouteActivity;
	pledgedPower: Power;
	from: Position;
	maxDistanceLy: number;
	observedSince: Date;
	pad?: 'S' | 'M' | 'L';
}

/**
 * Routes with both ends within range where `activity` earns the Pledged Power Merits, with every
 * input observed since `observedSince`: at most three origins for each destination, nearest
 * destination first, at most `CANDIDATE_LIMIT` of them.
 */
export async function routeCandidates(
	db: Database,
	search: RouteSearch
): Promise<RouteCandidate[]> {
	const { activity, pledgedPower, from, maxDistanceLy, observedSince, pad } = search;
	// Only Trade is served so far; see SERVED_ROUTE_ACTIVITIES.
	if (activity !== 'trade') return [];
	const candidates: RouteCandidate[] = [];
	let after: RoutePageEnd | undefined;
	for (;;) {
		const page = await tradeRoutesWithin(db, {
			pledgedPower,
			from,
			maxDistanceLy,
			observedSince,
			limit: PAGE_SIZE,
			...(pad === undefined ? {} : { pad }),
			...(after === undefined ? {} : { after })
		});
		for (const route of page.routes) {
			const candidate = tradeCandidate(route, search);
			if (candidate === undefined) continue;
			candidates.push(candidate);
			if (candidates.length === CANDIDATE_LIMIT) return candidates;
		}
		if (page.end === undefined) return candidates;
		after = page.end;
	}
}

/** The candidate a Trade pairing makes, or `undefined` when it earns the Pledged Power nothing. */
function tradeCandidate(route: TradeRouteRow, search: RouteSearch): RouteCandidate | undefined {
	const origin = judgedEnd(route.origin);
	const destination = judgedEnd(route.destination);
	const inputs = routeInputs(search, route, origin, destination);
	if (inputs === undefined) return undefined;
	return {
		origin: { kind: 'station', ...routeEnd(route.origin, origin) },
		destination: routeEnd(route.destination, destination),
		distanceLy: route.distanceLy,
		commodity: route.commodity,
		creditsPerTon: route.profitPerTon,
		profitRatio: route.profitRatio,
		observedAt: isoTimes({
			...inputs,
			originMarket: route.origin.marketObservedAt,
			destinationMarket: route.destination.marketObservedAt
		})
	};
}

function judgedEnd(station: RouteStationRow): JudgedSystem {
	return judgedSystem(station.system, station.system.possibleSupportingSystems);
}

function routeEnd(station: RouteStationRow, judged: JudgedSystem): RouteEnd {
	return { name: station.name, system: judged.system, distanceLy: station.distanceLy };
}

/**
 * When each input every Route has was observed, or `undefined` when the Route earns the Pledged
 * Power nothing or an input that decides so is older than `observedSince`.
 */
function routeInputs(
	{ activity, pledgedPower, observedSince }: RouteSearch,
	route: {
		origin: RouteStationRow;
		destination: RouteStationRow;
		distanceLy: number;
		profitRatio?: number;
	},
	origin: JudgedSystem,
	destination: JudgedSystem
): Record<string, Date> | undefined {
	const eligibility = routeEligibility(
		activity,
		{
			origin: origin.system,
			destination: destination.system,
			distanceLy: route.distanceLy,
			...(route.profitRatio === undefined ? {} : { profitRatio: route.profitRatio })
		},
		pledgedPower
	);
	if (eligibility === undefined) return undefined;

	const inputs: Record<string, Date> = {
		originSystem: route.origin.system.observedAt,
		destinationSystem: route.destination.system.observedAt,
		origin: route.origin.observedAt,
		destination: route.destination.observedAt
	};
	const carrier = strongholdCarrierInput(
		activity,
		route.destination.system,
		pledgedPower,
		observedSince
	);
	if (carrier === 'stale') return undefined;
	if (carrier !== undefined) inputs.strongholdCarrier = carrier;
	if (eligibility.operation === 'Acquisition') {
		const support = newestSupport(destination.supporting, pledgedPower);
		if (support !== undefined) inputs.supportingSystem = support;
	}
	return inputs;
}
