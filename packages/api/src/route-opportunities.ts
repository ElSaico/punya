import {
	miningRoutesWithin,
	powerCommoditiesRoutesWithin,
	tradeRoutesWithin,
	type Database,
	type Position,
	type RoutePage,
	type RoutePageEnd,
	type RouteRingRow,
	type RoutesWithinOptions,
	type RouteStationRow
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

/** A pairing the database returned, in the shape every Route Activity shares. */
interface Pairing {
	origin: RouteStationRow | RouteRingRow;
	destination: RouteStationRow;
	distanceLy: number;
	commodity?: string;
	creditsPerTon?: number;
	profitRatio?: number;
}

type PageReader = (db: Database, options: RoutesWithinOptions) => Promise<RoutePage<Pairing>>;

/** How each Route Activity served so far reads a page of pairings. */
const PAGE_READERS: Partial<Record<RouteActivity, PageReader>> = {
	trade: async (db, options) => {
		const page = await tradeRoutesWithin(db, options);
		return {
			...page,
			routes: page.routes.map(({ profitPerTon, ...route }) => ({
				...route,
				creditsPerTon: profitPerTon
			}))
		};
	},
	'power-commodities': powerCommoditiesRoutesWithin,
	mining: async (db, options) => {
		const page = await miningRoutesWithin(db, options);
		return {
			...page,
			routes: page.routes.map(({ sellPrice, ...route }) => ({
				...route,
				creditsPerTon: sellPrice
			}))
		};
	}
};

export function isServedRouteActivity(activity: string): activity is RouteActivity {
	return Object.hasOwn(PAGE_READERS, activity);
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
 * destination first, at most `CANDIDATE_LIMIT` of them. None for an Activity not served yet.
 */
export async function routeCandidates(
	db: Database,
	search: RouteSearch
): Promise<RouteCandidate[]> {
	const { activity, pledgedPower, from, maxDistanceLy, observedSince, pad } = search;
	const readPage = PAGE_READERS[activity];
	if (readPage === undefined) return [];
	const candidates: RouteCandidate[] = [];
	let after: RoutePageEnd | undefined;
	for (;;) {
		const page = await readPage(db, {
			pledgedPower,
			from,
			maxDistanceLy,
			observedSince,
			limit: PAGE_SIZE,
			...(pad === undefined ? {} : { pad }),
			...(after === undefined ? {} : { after })
		});
		for (const pairing of page.routes) {
			const candidate = routeCandidate(pairing, search);
			if (candidate === undefined) continue;
			candidates.push(candidate);
			if (candidates.length === CANDIDATE_LIMIT) return candidates;
		}
		if (page.end === undefined) return candidates;
		after = page.end;
	}
}

/** The candidate a pairing makes, or `undefined` when it earns the Pledged Power nothing. */
function routeCandidate(pairing: Pairing, search: RouteSearch): RouteCandidate | undefined {
	const origin = judgedEnd(pairing.origin);
	const destination = judgedEnd(pairing.destination);
	const inputs = routeInputs(search, pairing, origin, destination);
	if (inputs === undefined) return undefined;
	const { commodity, creditsPerTon, profitRatio } = pairing;
	return {
		origin: { kind: pairing.origin.kind, ...routeEnd(pairing.origin, origin) },
		destination: routeEnd(pairing.destination, destination),
		distanceLy: pairing.distanceLy,
		...(commodity === undefined ? {} : { commodity }),
		...(creditsPerTon === undefined ? {} : { creditsPerTon }),
		...(profitRatio === undefined ? {} : { profitRatio }),
		observedAt: isoTimes(inputs)
	};
}

function judgedEnd(end: RouteStationRow | RouteRingRow): JudgedSystem {
	return judgedSystem(end.system, end.system.possibleSupportingSystems);
}

function routeEnd(end: RouteStationRow | RouteRingRow, judged: JudgedSystem): RouteEnd {
	return { name: end.name, system: judged.system, distanceLy: end.distanceLy };
}

/**
 * When each input of the Route was observed, or `undefined` when the Route earns the Pledged
 * Power nothing or an input that decides so is older than `observedSince`.
 */
function routeInputs(
	{ activity, pledgedPower, observedSince }: RouteSearch,
	route: Pairing,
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
	if (route.origin.kind === 'ring') inputs.hotspot = route.origin.hotspotObservedAt;
	if (route.origin.kind === 'station' && route.origin.marketObservedAt !== undefined) {
		inputs.originMarket = route.origin.marketObservedAt;
	}
	if (route.destination.marketObservedAt !== undefined) {
		inputs.destinationMarket = route.destination.marketObservedAt;
	}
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
