import {
	sitesWithin,
	type Database,
	type Position,
	type SiteKind,
	type SitePageEnd,
	type SiteRow,
	type SitesWithinOptions
} from '@punya/db';
import {
	siteEligibility,
	type Power,
	type SiteActivity,
	type SiteOpportunityCandidate
} from '@punya/domain';
import {
	isoTimes,
	judgedSystem,
	newestSupport,
	strongholdCarrierInput
} from './powerplay-system.ts';

/** At most this many candidates are returned: the nearest eligible ones. */
const CANDIDATE_LIMIT = 500;

/** Rows read from the database at a time while gathering eligible candidates. */
const PAGE_SIZE = 2000;

/**
 * Station types with holoscreens: the orbital ports. The journal calls an Ocellus a "Bernal".
 * Carriers, megaships, surface ports and settlements have none.
 */
const ORBITAL_PORTS = [
	'Coriolis',
	'Orbis',
	'Ocellus',
	'Bernal',
	'Dodec',
	'AsteroidBase',
	'Outpost'
];

/** Where each Site Activity happens. */
const SITES: Readonly<Record<SiteActivity, SitesWithinOptions['sites']>> = {
	'bounty-hunting': { signals: ['resource-extraction-site', 'conflict-zone'] },
	'holoscreen-hacking': { stationTypes: ORBITAL_PORTS },
	'megaship-scanning': { signals: ['megaship'] }
};

/** A Site the API returns: what the domain ranks, plus what kind of place it is. */
export interface SiteCandidate extends SiteOpportunityCandidate {
	kind: SiteKind;
}

export interface SiteSearch {
	activity: SiteActivity;
	pledgedPower: Power;
	from: Position;
	maxDistanceLy: number;
	observedSince: Date;
}

/**
 * The nearest Sites within range where `activity` earns the Pledged Power Merits, with every input
 * observed since `observedSince`, nearest first, at most `CANDIDATE_LIMIT` of them.
 */
export async function siteCandidates(db: Database, search: SiteSearch): Promise<SiteCandidate[]> {
	const { activity, from, maxDistanceLy, observedSince } = search;
	const candidates: SiteCandidate[] = [];
	let after: SitePageEnd | undefined;
	for (;;) {
		const rows = await sitesWithin(db, {
			sites: SITES[activity],
			from,
			maxDistanceLy,
			observedSince,
			limit: PAGE_SIZE,
			...(after === undefined ? {} : { after })
		});
		for (const row of rows) {
			const candidate = siteCandidate(row, search);
			if (candidate === undefined) continue;
			candidates.push(candidate);
			if (candidates.length === CANDIDATE_LIMIT) return candidates;
		}
		const last = rows.at(-1);
		if (last === undefined || rows.length < PAGE_SIZE) return candidates;
		after = { distanceLy: last.distanceLy, id: last.id };
	}
}

/**
 * The candidate a stored Site makes, or `undefined` when the Activity earns the Pledged Power
 * nothing there or an input that decides so is older than `observedSince`.
 */
function siteCandidate(
	{ kind, name, observedAt, system, distanceLy, possibleSupportingSystems }: SiteRow,
	{ activity, pledgedPower, observedSince }: SiteSearch
): SiteCandidate | undefined {
	const judged = judgedSystem(system, possibleSupportingSystems);
	if (siteEligibility(activity, judged.system, pledgedPower) === undefined) return undefined;

	const inputs: Record<string, Date> = {
		system: system.observedAt,
		[kind === 'station' ? 'station' : 'signal']: observedAt
	};
	const carrier = strongholdCarrierInput(activity, system, pledgedPower, observedSince);
	if (carrier === 'stale') return undefined;
	if (carrier !== undefined) inputs.strongholdCarrier = carrier;
	// Acquisition rests on a Supporting System: the most recently observed one is the best evidence.
	const support = newestSupport(judged.supporting, pledgedPower);
	if (support !== undefined) inputs.supportingSystem = support;

	return { kind, name, distanceLy, system: judged.system, observedAt: isoTimes(inputs) };
}
