import {
	MIN_TRADE_PROFIT,
	supportingRangeLy,
	type ConflictProgress,
	type Power,
	type PowerplayState
} from '@punya/domain';
import { sql, type AnyColumn, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Database } from './client.ts';
import type { Position } from './position.ts';
import {
	marketCommodities,
	marketSnapshots,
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
	id: number;
	name: string;
	observedAt: Date;
	/** When its market was observed. */
	marketObservedAt: Date;
	system: RouteSystemRow;
	distanceLy: number;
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
type MarketColumns = Record<'observedAt', AnyColumn>;

const dst = alias(stations, 'dst');
const dsys = alias(systems, 'dsys');
const dmarket = alias(marketSnapshots, 'dmarket');
const dline = alias(marketCommodities, 'dline');
const ost = alias(stations, 'ost');
const osys = alias(systems, 'osys');
const omarket = alias(marketSnapshots, 'omarket');
const oline = alias(marketCommodities, 'oline');

/**
 * Trade pairings for `pledgedPower` with both ends within `maxDistanceLy` of `from`, a page of
 * `limit` destinations at a time, nearest destination first; destinations without an origin are
 * counted in the page but return no Route. Each destination keeps its
 * `ORIGINS_PER_DESTINATION` most profitable origins, each with its most profitable commodity.
 *
 * Only pairings whose shape can earn Merits are read: a destination the Pledged Power controls,
 * from any origin, or an Unoccupied destination, from a Supporting System of the Pledged Power.
 * The domain still decides eligibility.
 */
export async function tradeRoutesWithin(
	db: Database,
	{ pledgedPower, from, maxDistanceLy, observedSince, pad, limit, after }: RoutesWithinOptions
): Promise<RoutePage<TradeRouteRow>> {
	const ref = sql`ST_MakePoint(${from.x}::float8, ${from.y}::float8, ${from.z}::float8)`;
	const since = sql`${observedSince.toISOString()}::timestamptz`;
	const fortifiedRange = supportingRangeLy('Fortified');
	const strongholdRange = supportingRangeLy('Stronghold');

	const usableEnd = (station: StationColumns, system: SystemColumns, market: MarketColumns) =>
		sql.join(
			[
				sql`ST_3DDWithin(${system.position}, ${ref}, ${maxDistanceLy}::float8)`,
				sql`${station.observedAt} >= ${since}`,
				sql`${system.observedAt} >= ${since}`,
				sql`${market.observedAt} >= ${since}`,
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
	const afterPage: SQL =
		after === undefined
			? sql`true`
			: sql`(ST_3DDistance(${dsys.position}, ${ref}), ${dst.id}) > (${after.distanceLy}::float8, ${after.id})`;

	const rows = await db.execute<RawRoute>(sql`
		SELECT
			${stationColumns(dst, dsys, dmarket, ref, observedSince, 'd')},
			best.*
		FROM (
			SELECT ${dst.id} AS id
			FROM ${stations} AS dst
			JOIN ${marketSnapshots} AS dmarket ON ${dmarket.stationId} = ${dst.id}
			JOIN ${systems} AS dsys ON ${dsys.id64} = ${dst.systemId64}
			WHERE ${usableEnd(dst, dsys, dmarket)}
				AND (${dsys.powerplayState} = 'Unoccupied' OR ${dsys.controllingPower} = ${pledgedPower})
				AND ${afterPage}
			ORDER BY ST_3DDistance(${dsys.position}, ${ref}), ${dst.id}
			LIMIT ${limit}
		) AS page
		JOIN ${stations} AS dst ON ${dst.id} = page.id
		JOIN ${marketSnapshots} AS dmarket ON ${dmarket.stationId} = ${dst.id}
		JOIN ${systems} AS dsys ON ${dsys.id64} = ${dst.systemId64}
		LEFT JOIN LATERAL (
			SELECT * FROM (
				SELECT DISTINCT ON (${ost.id})
					${stationColumns(ost, osys, omarket, ref, observedSince, 'o')},
					ST_3DDistance(${osys.position}, ${dsys.position}) AS "pairDistanceLy",
					${oline.commodity} AS "commodity",
					${dline.sellPrice} - ${oline.buyPrice} AS "profitPerTon",
					(${dline.sellPrice} - ${oline.buyPrice})::float8 / ${oline.buyPrice} AS "profitRatio"
				FROM ${marketCommodities} AS dline
				JOIN ${marketCommodities} AS oline ON ${oline.commodity} = ${dline.commodity}
				JOIN ${stations} AS ost ON ${ost.id} = ${oline.stationId}
				JOIN ${marketSnapshots} AS omarket ON ${omarket.stationId} = ${ost.id}
				JOIN ${systems} AS osys ON ${osys.id64} = ${ost.systemId64}
				WHERE ${dline.stationId} = ${dst.id}
					AND ${dline.demand} > 0
					AND ${oline.stock} > 0
					AND ${oline.buyPrice} > 0
					AND (${dline.sellPrice} - ${oline.buyPrice})::float8 / ${oline.buyPrice} >= ${MIN_TRADE_PROFIT}::float8
					AND ${ost.id} <> ${dst.id}
					AND ${usableEnd(ost, osys, omarket)}
					AND (${dsys.powerplayState} <> 'Unoccupied' OR (
						${osys.controllingPower} = ${pledgedPower} AND (
							(${osys.powerplayState} = 'Fortified'
								AND ST_3DDWithin(${osys.position}, ${dsys.position}, ${fortifiedRange}::float8))
							OR (${osys.powerplayState} = 'Stronghold'
								AND ST_3DDWithin(${osys.position}, ${dsys.position}, ${strongholdRange}::float8))
						)
					))
				ORDER BY ${ost.id}, "profitPerTon" DESC, "commodity"
			) AS origins
			ORDER BY "profitPerTon" DESC, "pairDistanceLy", "oId"
			LIMIT ${ORIGINS_PER_DESTINATION}
		) AS best ON true
		ORDER BY "dDistanceLy", "dId", "profitPerTon" DESC, "pairDistanceLy", "oId"
	`);

	const routes = rows
		.filter((row) => row.oId !== null)
		.map((row) => ({
			origin: stationRow(row, 'o'),
			destination: stationRow(row, 'd'),
			distanceLy: Number(row.pairDistanceLy),
			commodity: row.commodity as string,
			profitPerTon: Number(row.profitPerTon),
			profitRatio: Number(row.profitRatio)
		}));
	return { routes, ...pageEnd(rows, limit) };
}

/** Where a page of destinations ended, if it was full so another page may follow. */
function pageEnd(rows: readonly RawRoute[], limit: number): { end?: RoutePageEnd } {
	const destinations = new Set(rows.map((row) => Number(row.dId)));
	const last = rows.at(-1);
	if (destinations.size < limit || last === undefined) return {};
	return { end: { distanceLy: Number(last.dDistanceLy), id: Number(last.dId) } };
}

type Side = 'o' | 'd';

/** The columns describing one end of a Route, prefixed with `side` so both ends fit in one row. */
function stationColumns(
	station: StationColumns,
	system: SystemColumns,
	market: MarketColumns,
	ref: SQL,
	observedSince: Date,
	side: Side
): SQL {
	const name = (column: string) => sql.identifier(`${side}${column}`);
	return sql.join(
		[
			sql`${station.id} AS ${name('Id')}`,
			sql`${station.name} AS ${name('Name')}`,
			sql`${station.observedAt} AS ${name('ObservedAt')}`,
			sql`${market.observedAt} AS ${name('MarketObservedAt')}`,
			sql`ST_3DDistance(${system.position}, ${ref}) AS ${name('DistanceLy')}`,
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
			sql`${possibleSupportingSystemsOf(system, observedSince)} AS ${name('PossibleSupportingSystems')}`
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

/** A row of both ends' columns, keyed by `stationColumns` names, and the pairing's own. */
type RawRoute = Record<string, unknown>;

/** A timestamp as the driver returns it from a raw query: text, or a `Date` if parsed. */
const toDate = (value: unknown) => new Date(value as string | Date);

/** One end of the Route in `row`, from the columns `stationColumns` named for `side`. */
function stationRow(row: RawRoute, side: Side): RouteStationRow {
	const at = (column: string) => row[`${side}${column}`];
	const system = at('System') as RawRouteSystem;
	return {
		id: Number(at('Id')),
		name: at('Name') as string,
		observedAt: toDate(at('ObservedAt')),
		marketObservedAt: toDate(at('MarketObservedAt')),
		distanceLy: Number(at('DistanceLy')),
		system: {
			...system,
			observedAt: toDate(system.observedAt),
			strongholdCarrierObservedAt:
				system.strongholdCarrierObservedAt === null
					? null
					: toDate(system.strongholdCarrierObservedAt),
			possibleSupportingSystems: parsePossibleSupportingSystems(
				at('PossibleSupportingSystems') as RawPossibleSupportingSystem[]
			)
		}
	};
}
