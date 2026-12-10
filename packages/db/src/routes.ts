import {
	CONFLICT_THRESHOLD,
	isVulnerableTo,
	MIN_TRADE_PROFIT,
	POWERS,
	supportingRangeLy,
	type Activity,
	type ConflictProgress,
	type Power,
	type PowerplayState
} from '@punya/domain';
import { sql, type AnyColumn, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Database } from './client.ts';
import type { Position } from './position.ts';
import {
	hotspots,
	marketCommodities,
	marketSnapshots,
	rings,
	STRONGHOLD_CARRIER_STATION_TYPE,
	stations,
	systems
} from './schema.ts';
import {
	parsePossibleSupportingSystems,
	possibleSupportingSystemsOf,
	type PossibleSupportingSystem,
	type RawPossibleSupportingSystem
} from './supporting-systems.ts';

/** Station types that move and set their own markets, so never make a Route end. */
const CARRIER_TYPES = ['FleetCarrier', STRONGHOLD_CARRIER_STATION_TYPE];

/** The largest landing pad sizes a ship needing each pad can use. */
const PADS_FITTING: Readonly<Record<'S' | 'M' | 'L', readonly ('S' | 'M' | 'L')[]>> = {
	S: ['S', 'M', 'L'],
	M: ['M', 'L'],
	L: ['L']
};

/** Origins kept for each destination: the best by the Route Activity's measure. */
export const ORIGINS_PER_DESTINATION = 3;

/** What a Route needs to know about a system at either end. */
export interface RouteSystemRow {
	name: string;
	powerplayState: PowerplayState;
	controllingPower: Power | null;
	conflictProgress: ConflictProgress[];
	strongholdCarrier: boolean;
	strongholdCarrierObservedAt: Date | null;
	stateProgress: number | null;
	observedAt: Date;
	/**
	 * For an Unoccupied system, the Fortified and Stronghold systems within the furthest Supporting
	 * System range, observed since `observedSince`; empty for a controlled system.
	 */
	possibleSupportingSystems: PossibleSupportingSystem[];
}

/** A station at one end of a Route, with its distance from the point searched from. */
export interface RouteStationRow {
	kind: 'station';
	id: number;
	name: string;
	observedAt: Date;
	/** When its market was observed, for an end whose market the Route uses. */
	marketObservedAt?: Date;
	system: RouteSystemRow;
	distanceLy: number;
}

/** A ring a Mining Route starts from, with its distance from the point searched from. */
export interface RouteRingRow {
	kind: 'ring';
	name: string;
	observedAt: Date;
	/** When the ring's hotspot for the Route's commodity was observed. */
	hotspotObservedAt: Date;
	system: RouteSystemRow;
	distanceLy: number;
}

/** A Mining pairing: a ring's hotspot commodity, sold at a market that buys it. */
export interface MiningRouteRow {
	origin: RouteRingRow;
	destination: RouteStationRow;
	/** Distance between the ring's system and the destination's. */
	distanceLy: number;
	commodity: string;
	/** What the destination pays per ton of the commodity. */
	sellPrice: number;
}

/** A Trade pairing: the most profitable commodity of at least the minimum profit between two markets. */
export interface TradeRouteRow {
	origin: RouteStationRow;
	destination: RouteStationRow;
	/** Distance between the origin and destination systems. */
	distanceLy: number;
	commodity: string;
	/** Destination sale price minus origin purchase price. */
	profitPerTon: number;
	/** Profit over the origin purchase price. */
	profitRatio: number;
}

/** A Power Commodities pairing: Power Contact to Power Contact. */
export interface PowerCommoditiesRouteRow {
	origin: RouteStationRow;
	destination: RouteStationRow;
	/** Distance between the origin and destination systems. */
	distanceLy: number;
}

/** Where a page of Routes ended: its last destination, so the next page starts after it. */
export interface RoutePageEnd {
	distanceLy: number;
	id: number;
}

/** A page of Routes for up to `limit` destinations, and where it ended if more may follow. */
export interface RoutePage<Route> {
	routes: Route[];
	end?: RoutePageEnd;
}

export interface RoutesWithinOptions {
	pledgedPower: Power;
	from: Position;
	maxDistanceLy: number;
	/** Only Routes whose every input was observed at or after this time. */
	observedSince: Date;
	/** The landing pad the ship needs; stations without a pad that fits, or of unknown pad, are left out. */
	pad?: 'S' | 'M' | 'L';
	/** Destinations per page. */
	limit: number;
	/** Start after this destination, the last of the previous page. */
	after?: RoutePageEnd;
}

/** The columns of a Route end's tables that the query reads, from the table or any alias of it. */
type StationColumns = Record<'id' | 'name' | 'type' | 'landingPad' | 'observedAt', AnyColumn>;
type SystemColumns = Record<
	| 'name'
	| 'position'
	| 'powerplayState'
	| 'controllingPower'
	| 'conflictProgress'
	| 'strongholdCarrier'
	| 'strongholdCarrierObservedAt'
	| 'stateProgress'
	| 'observedAt',
	AnyColumn
>;

const dst = alias(stations, 'dst');
const dsys = alias(systems, 'dsys');
const dmarket = alias(marketSnapshots, 'dmarket');
const dline = alias(marketCommodities, 'dline');
const ost = alias(stations, 'ost');
const osys = alias(systems, 'osys');
const omarket = alias(marketSnapshots, 'omarket');
const oline = alias(marketCommodities, 'oline');
const oring = alias(rings, 'oring');
const ohotspot = alias(hotspots, 'ohotspot');

/** The parts of a Route query that differ between Route Activities. */
interface RouteQuery {
	/** Joins the destination station `dst` and its system `dsys` need, such as its market. */
	destinationJoins: SQL;
	/** What the destination must satisfy besides being a usable station. */
	destinationWhere: SQL;
	/** When the destination's market was observed, or SQL `NULL` when the Route uses none. */
	destinationMarketObservedAt: SQL;
	/**
	 * A `LATERAL` subquery giving the destination's best origins: their columns as `endColumns`
	 * names them for side `o`, a `"pairDistanceLy"`, an `"originRank"` from 1 (best), and the
	 * Activity's own columns.
	 */
	origins: SQL;
}

/** What every Route query needs from the search. */
interface RouteContext {
	ref: SQL;
	options: RoutesWithinOptions;
}

/**
 * Trade pairings for `pledgedPower` with both ends within `maxDistanceLy` of `from`, a page of
 * `limit` destinations at a time, nearest destination first; destinations without an origin are
 * counted in the page but return no Route. Each destination keeps its `ORIGINS_PER_DESTINATION`
 * most profitable origins, each with its most profitable commodity.
 *
 * Only pairings whose shape can earn Merits are read: a destination the Pledged Power controls,
 * from any origin, or an Unoccupied destination, from a Supporting System of the Pledged Power.
 * The domain still decides eligibility.
 */
export async function tradeRoutesWithin(
	db: Database,
	options: RoutesWithinOptions
): Promise<RoutePage<TradeRouteRow>> {
	const context = routeContext(options);
	const { pledgedPower } = options;
	const profitPerTon = sql`${dline.sellPrice} - ${oline.buyPrice}`;
	const page = await routePage(db, context, {
		destinationJoins: sql`JOIN ${marketSnapshots} AS dmarket ON ${dmarket.stationId} = ${dst.id}`,
		destinationWhere: sql`${fresh(dmarket.observedAt, options)}
			AND (${dsys.powerplayState} = 'Unoccupied' OR ${dsys.controllingPower} = ${pledgedPower})`,
		destinationMarketObservedAt: sql`${dmarket.observedAt}`,
		origins: sql`
			SELECT *, row_number() OVER (ORDER BY "profitPerTon" DESC, "pairDistanceLy", "oId") AS "originRank"
			FROM (
				SELECT DISTINCT ON (${ost.id})
					${originColumns(context, sql`${omarket.observedAt}`)},
					${oline.commodity} AS "commodity",
					${profitPerTon} AS "profitPerTon",
					(${profitPerTon})::float8 / ${oline.buyPrice} AS "profitRatio"
				FROM ${marketCommodities} AS dline
				JOIN ${marketCommodities} AS oline ON ${oline.commodity} = ${dline.commodity}
				JOIN ${stations} AS ost ON ${ost.id} = ${oline.stationId}
				JOIN ${marketSnapshots} AS omarket ON ${omarket.stationId} = ${ost.id}
				JOIN ${systems} AS osys ON ${osys.id64} = ${ost.systemId64}
				WHERE ${dline.stationId} = ${dst.id}
					AND ${dline.demand} > 0
					AND ${oline.stock} > 0
					AND ${oline.buyPrice} > 0
					AND (${profitPerTon})::float8 / ${oline.buyPrice} >= ${MIN_TRADE_PROFIT}::float8
					AND ${ost.id} <> ${dst.id}
					AND ${usableStation(ost, osys, context)}
					AND ${fresh(omarket.observedAt, options)}
					AND (${dsys.powerplayState} <> 'Unoccupied' OR ${supportsAcquisition(pledgedPower)})
				ORDER BY ${ost.id}, "profitPerTon" DESC, "commodity"
			) AS origins
			ORDER BY "originRank"
			LIMIT ${ORIGINS_PER_DESTINATION}`
	});
	return {
		...page,
		routes: page.rows.map((row) => ({
			...pairing(row),
			commodity: row.commodity as string,
			profitPerTon: Number(row.profitPerTon),
			profitRatio: Number(row.profitRatio)
		}))
	};
}

/**
 * Power Commodities pairings for `pledgedPower`, paged as `tradeRoutesWithin` pages them: Power
 * Contact to Power Contact, each destination keeping its `ORIGINS_PER_DESTINATION` nearest origins.
 *
 * Only pairings whose shape can earn Merits are read: to an Unoccupied destination from a Supporting
 * System of the Pledged Power, to one the Pledged Power controls from another of its Strongholds,
 * and to a rival's from any of its Strongholds. The domain still decides eligibility.
 */
export async function powerCommoditiesRoutesWithin(
	db: Database,
	options: RoutesWithinOptions
): Promise<RoutePage<PowerCommoditiesRouteRow>> {
	const context = routeContext(options);
	const { pledgedPower } = options;
	const pairDistance = sql`ST_3DDistance(${osys.position}, ${dsys.position})`;
	const friendlyStronghold = sql`(${osys.powerplayState} = 'Stronghold' AND ${osys.controllingPower} = ${pledgedPower})`;
	const page = await routePage(db, context, {
		destinationJoins: sql``,
		destinationWhere: hasPowerContact(dst),
		destinationMarketObservedAt: sql`NULL::timestamptz`,
		origins: sql`
			SELECT
				${originColumns(context, sql`NULL::timestamptz`)},
				row_number() OVER (ORDER BY ${pairDistance}, ${ost.id}) AS "originRank"
			FROM ${stations} AS ost
			JOIN ${systems} AS osys ON ${osys.id64} = ${ost.systemId64}
			WHERE ${hasPowerContact(ost)}
				AND ${ost.id} <> ${dst.id}
				AND ${usableStation(ost, osys, context)}
				AND CASE
					WHEN ${dsys.powerplayState} = 'Unoccupied' THEN ${supportsAcquisition(pledgedPower)}
					WHEN ${dsys.controllingPower} = ${pledgedPower}
						THEN ${friendlyStronghold} AND ${osys.id64} <> ${dsys.id64}
					ELSE ${friendlyStronghold}
				END
			ORDER BY ${pairDistance}, ${ost.id}
			LIMIT ${ORIGINS_PER_DESTINATION}`
	});
	return { ...page, routes: page.rows.map(pairing) };
}

/**
 * Mining pairings for `pledgedPower`, paged as `tradeRoutesWithin` pages them: a ring's hotspot
 * commodity to a market that buys it, each ring with the commodity the destination pays most for,
 * each destination keeping the `ORIGINS_PER_DESTINATION` rings whose commodity it pays most for.
 *
 * Only pairings whose shape can earn Merits are read: to an Unoccupied destination from a ring in a
 * Supporting System of the Pledged Power, or in the destination's own system where a rival
 * vulnerable to Mining contests it; otherwise from a ring in the destination's own system. The
 * domain still decides eligibility.
 */
export async function miningRoutesWithin(
	db: Database,
	options: RoutesWithinOptions
): Promise<RoutePage<MiningRouteRow>> {
	const context = routeContext(options);
	const { pledgedPower, maxDistanceLy } = options;
	const { ref } = context;
	const pairDistance = sql`ST_3DDistance(${osys.position}, ${dsys.position})`;
	const sameSystem = sql`${osys.id64} = ${dsys.id64}`;
	const page = await routePage(db, context, {
		destinationJoins: sql`JOIN ${marketSnapshots} AS dmarket ON ${dmarket.stationId} = ${dst.id}`,
		destinationWhere: fresh(dmarket.observedAt, options),
		destinationMarketObservedAt: sql`${dmarket.observedAt}`,
		origins: sql`
			SELECT *, row_number() OVER (ORDER BY "sellPrice" DESC, "pairDistanceLy", "oName") AS "originRank"
			FROM (
				SELECT DISTINCT ON (${oring.systemId64}, ${oring.name})
					${oring.name} AS "oName",
					${oring.observedAt} AS "oObservedAt",
					${ohotspot.observedAt} AS "oHotspotObservedAt",
					ST_3DDistance(${osys.position}, ${ref}) AS "oDistanceLy",
					${systemColumns(osys, context, 'o')},
					${pairDistance} AS "pairDistanceLy",
					${ohotspot.commodity} AS "commodity",
					${dline.sellPrice} AS "sellPrice"
				FROM ${hotspots} AS ohotspot
				JOIN ${rings} AS oring
					ON ${oring.systemId64} = ${ohotspot.systemId64} AND ${oring.name} = ${ohotspot.ringName}
				JOIN ${systems} AS osys ON ${osys.id64} = ${oring.systemId64}
				JOIN ${marketCommodities} AS dline
					ON ${dline.stationId} = ${dst.id} AND ${dline.commodity} = ${ohotspot.commodity}
				WHERE ${dline.demand} > 0
					AND ${dline.sellPrice} > 0
					AND ST_3DDWithin(${osys.position}, ${ref}, ${maxDistanceLy}::float8)
					AND ${fresh(osys.observedAt, options)}
					AND ${fresh(oring.observedAt, options)}
					AND ${fresh(ohotspot.observedAt, options)}
					AND CASE
						WHEN ${dsys.powerplayState} = 'Unoccupied'
							THEN ${supportsAcquisition(pledgedPower)}
								OR (${sameSystem} AND ${contestedByRivalVulnerableTo('mining', pledgedPower)})
						ELSE ${sameSystem}
					END
				ORDER BY ${oring.systemId64}, ${oring.name}, "sellPrice" DESC, "commodity"
			) AS origins
			ORDER BY "originRank"
			LIMIT ${ORIGINS_PER_DESTINATION}`
	});
	return {
		...page,
		routes: page.rows.map((row) => ({
			origin: ringRow(row),
			destination: stationRow(row, 'd'),
			distanceLy: Number(row.pairDistanceLy),
			commodity: row.commodity as string,
			sellPrice: Number(row.sellPrice)
		}))
	};
}

/**
 * Whether the destination system `dsys` is a Contested System that a rival of `pledgedPower`
 * vulnerable to `activity` contends for: where the domain lets the Activity's Undermining origin
 * rule serve Acquisition.
 */
function contestedByRivalVulnerableTo(activity: Activity, pledgedPower: Power): SQL {
	const rivals = POWERS.filter(
		(power) => power !== pledgedPower && isVulnerableTo(power, activity)
	);
	if (rivals.length === 0) return sql`false`;
	const contender = sql`(c->>'progress')::float8 >= ${CONFLICT_THRESHOLD}::float8`;
	return sql`(
		(SELECT count(*) FROM jsonb_array_elements(${dsys.conflictProgress}) AS c WHERE ${contender}) >= 2
		AND EXISTS (
			SELECT 1 FROM jsonb_array_elements(${dsys.conflictProgress}) AS c
			WHERE ${contender} AND c->>'power' IN (${sql.join(
				rivals.map((power) => sql`${power}`),
				sql`, `
			)})
		)
	)`;
}

function routeContext(options: RoutesWithinOptions): RouteContext {
	const { from } = options;
	return {
		ref: sql`ST_MakePoint(${from.x}::float8, ${from.y}::float8, ${from.z}::float8)`,
		options
	};
}

/**
 * The rows of one page of destinations, each joined to its best origins, nearest destination first
 * and best origin first; a destination without an origin gives one row with no origin.
 */
async function routePage(
	db: Database,
	context: RouteContext,
	query: RouteQuery
): Promise<{ rows: RawRoute[]; end?: RoutePageEnd }> {
	const { ref, options } = context;
	const { limit, after } = options;
	const afterPage =
		after === undefined
			? sql`true`
			: sql`(ST_3DDistance(${dsys.position}, ${ref}), ${dst.id}) > (${after.distanceLy}::float8, ${after.id})`;
	const rows = await db.execute<RawRoute>(sql`
		SELECT
			${endColumns(dst, dsys, query.destinationMarketObservedAt, context, 'd')},
			best.*
		FROM (
			SELECT ${dst.id} AS id
			FROM ${stations} AS dst
			JOIN ${systems} AS dsys ON ${dsys.id64} = ${dst.systemId64}
			${query.destinationJoins}
			WHERE ${usableStation(dst, dsys, context)}
				AND ${query.destinationWhere}
				AND ${afterPage}
			ORDER BY ST_3DDistance(${dsys.position}, ${ref}), ${dst.id}
			LIMIT ${limit}
		) AS page
		JOIN ${stations} AS dst ON ${dst.id} = page.id
		JOIN ${systems} AS dsys ON ${dsys.id64} = ${dst.systemId64}
		${query.destinationJoins}
		LEFT JOIN LATERAL (${query.origins}) AS best ON true
		ORDER BY "dDistanceLy", "dId", "originRank"
	`);
	const destinations = new Set(rows.map((row) => Number(row.dId)));
	const last = rows.at(-1);
	const full = destinations.size === limit && last !== undefined;
	return {
		rows: rows.filter((row) => row.originRank !== null),
		...(full ? { end: { distanceLy: Number(last.dDistanceLy), id: Number(last.dId) } } : {})
	};
}

/** A station that can be a Route end: in range, observed since `observedSince`, no carrier, and fits the pad. */
function usableStation(
	station: StationColumns,
	system: SystemColumns,
	{ ref, options }: RouteContext
): SQL {
	const { maxDistanceLy, pad } = options;
	return sql.join(
		[
			sql`ST_3DDWithin(${system.position}, ${ref}, ${maxDistanceLy}::float8)`,
			fresh(station.observedAt, options),
			fresh(system.observedAt, options),
			sql`${station.type} NOT IN (${sql.join(
				CARRIER_TYPES.map((type) => sql`${type}`),
				sql`, `
			)})`,
			pad === undefined
				? sql`true`
				: sql`${station.landingPad} IN (${sql.join(
						PADS_FITTING[pad].map((size) => sql`${size}::landing_pad`),
						sql`, `
					)})`
		],
		sql` AND `
	);
}

function fresh(observedAt: AnyColumn, { observedSince }: RoutesWithinOptions): SQL {
	return sql`${observedAt} >= ${observedSince.toISOString()}::timestamptz`;
}

/** Whether `station` offers a Power Contact, stored as the journal's `powerplay` service. */
function hasPowerContact(station: Record<'services', AnyColumn>): SQL {
	return sql`'powerplay' = ANY(${station.services})`;
}

/** Whether the origin system `osys` is a Supporting System of `pledgedPower` covering `dsys`. */
function supportsAcquisition(pledgedPower: Power): SQL {
	return sql`(${osys.controllingPower} = ${pledgedPower} AND (
		(${osys.powerplayState} = 'Fortified'
			AND ST_3DDWithin(${osys.position}, ${dsys.position}, ${supportingRangeLy('Fortified')}::float8))
		OR (${osys.powerplayState} = 'Stronghold'
			AND ST_3DDWithin(${osys.position}, ${dsys.position}, ${supportingRangeLy('Stronghold')}::float8))
	))`;
}

/** The origin station `ost` in `osys`'s columns, and its distance to the destination. */
function originColumns(context: RouteContext, marketObservedAt: SQL): SQL {
	return sql`${endColumns(ost, osys, marketObservedAt, context, 'o')},
		ST_3DDistance(${osys.position}, ${dsys.position}) AS "pairDistanceLy"`;
}

/** The two ends of the pairing in `row`, and the distance between them. */
function pairing(row: RawRoute): PowerCommoditiesRouteRow {
	return {
		origin: stationRow(row, 'o'),
		destination: stationRow(row, 'd'),
		distanceLy: Number(row.pairDistanceLy)
	};
}

type Side = 'o' | 'd';

/** The columns describing one end of a Route, prefixed with `side` so both ends fit in one row. */
function endColumns(
	station: StationColumns,
	system: SystemColumns,
	marketObservedAt: SQL,
	context: RouteContext,
	side: Side
): SQL {
	const name = (column: string) => sql.identifier(`${side}${column}`);
	return sql.join(
		[
			sql`${station.id} AS ${name('Id')}`,
			sql`${station.name} AS ${name('Name')}`,
			sql`${station.observedAt} AS ${name('ObservedAt')}`,
			sql`${marketObservedAt} AS ${name('MarketObservedAt')}`,
			sql`ST_3DDistance(${system.position}, ${context.ref}) AS ${name('DistanceLy')}`,
			systemColumns(system, context, side)
		],
		sql`, `
	);
}

/** The columns describing the system at one end of a Route, prefixed with `side`. */
function systemColumns(system: SystemColumns, { options }: RouteContext, side: Side): SQL {
	const name = (column: string) => sql.identifier(`${side}${column}`);
	return sql.join(
		[
			sql`jsonb_build_object(
				'name', ${system.name},
				'powerplayState', ${system.powerplayState},
				'controllingPower', ${system.controllingPower},
				'conflictProgress', ${system.conflictProgress},
				'strongholdCarrier', ${system.strongholdCarrier},
				'strongholdCarrierObservedAt', ${system.strongholdCarrierObservedAt},
				'stateProgress', ${system.stateProgress},
				'observedAt', ${system.observedAt}
			) AS ${name('System')}`,
			sql`${possibleSupportingSystemsOf(system, options.observedSince)} AS ${name('PossibleSupportingSystems')}`
		],
		sql`, `
	);
}

/** A system as `jsonb_build_object` gives it, with its times as text. */
type RawRouteSystem = Omit<
	RouteSystemRow,
	'observedAt' | 'strongholdCarrierObservedAt' | 'possibleSupportingSystems'
> & {
	observedAt: string;
	strongholdCarrierObservedAt: string | null;
};

/** A row of both ends' columns, keyed by `endColumns` names, and the pairing's own. */
type RawRoute = Record<string, unknown>;

/** A timestamp as the driver returns it from a raw query: text, or a `Date` if parsed. */
const toDate = (value: unknown) => new Date(value as string | Date);

/** The station at one end of the Route in `row`, from the columns `endColumns` named for `side`. */
function stationRow(row: RawRoute, side: Side): RouteStationRow {
	const at = (column: string) => row[`${side}${column}`];
	const marketObservedAt = at('MarketObservedAt');
	return {
		kind: 'station',
		id: Number(at('Id')),
		name: at('Name') as string,
		observedAt: toDate(at('ObservedAt')),
		...(marketObservedAt === null ? {} : { marketObservedAt: toDate(marketObservedAt) }),
		distanceLy: Number(at('DistanceLy')),
		system: systemRow(row, side)
	};
}

/** The ring a Mining Route in `row` starts from. */
function ringRow(row: RawRoute): RouteRingRow {
	return {
		kind: 'ring',
		name: row.oName as string,
		observedAt: toDate(row.oObservedAt),
		hotspotObservedAt: toDate(row.oHotspotObservedAt),
		distanceLy: Number(row.oDistanceLy),
		system: systemRow(row, 'o')
	};
}

/** The system at one end of the Route in `row`, from the columns `systemColumns` named for `side`. */
function systemRow(row: RawRoute, side: Side): RouteSystemRow {
	const system = row[`${side}System`] as RawRouteSystem;
	return {
		...system,
		observedAt: toDate(system.observedAt),
		strongholdCarrierObservedAt:
			system.strongholdCarrierObservedAt === null
				? null
				: toDate(system.strongholdCarrierObservedAt),
		possibleSupportingSystems: parsePossibleSupportingSystems(
			row[`${side}PossibleSupportingSystems`] as RawPossibleSupportingSystem[]
		)
	};
}
