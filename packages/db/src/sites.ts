import { MAX_SUPPORTING_RANGE_LY, type Power, type PowerplayState } from '@punya/domain';
import { and, eq, getTableColumns, gte, inArray, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Database } from './client.ts';
import type { Position } from './position.ts';
import type { SystemRow } from './queries.ts';
import { signals, stations, systems } from './schema.ts';

/** A kind of FSS signal we store: a non-dockable megaship, a Resource Extraction Site or a conflict zone. */
export type SignalKind = (typeof signals.$inferSelect)['kind'];

/** Where a Site Activity happens: an FSS signal, or a station the commander flies to. */
export type SiteKind = SignalKind | 'station';

/**
 * A Fortified or Stronghold system near an Unoccupied system: one of its Supporting Systems if the
 * distance is within the range of its Powerplay State.
 */
export interface PossibleSupportingSystem {
	power: Power;
	state: PowerplayState;
	distanceLy: number;
	observedAt: Date;
}

/** Where a page of `sitesWithin` ended, so the next page starts after it. */
export interface SitePageEnd {
	distanceLy: number;
	id: number;
}

/** A Site and its system, with its distance from the point searched from. */
export interface SiteRow {
	/** Unique among Sites of one kind of source: signal or station. */
	id: number;
	kind: SiteKind;
	name: string;
	observedAt: Date;
	system: SystemRow;
	distanceLy: number;
	/**
	 * For an Unoccupied system, the Fortified and Stronghold systems within the furthest Supporting
	 * System range, observed since `observedSince`; empty for a controlled system.
	 */
	possibleSupportingSystems: PossibleSupportingSystem[];
}

export interface SitesWithinOptions {
	/** Signal kinds, or the station types, of the Sites wanted. */
	sites: { signals: readonly SignalKind[] } | { stationTypes: readonly string[] };
	from: Position;
	maxDistanceLy: number;
	/** Only Sites whose own observation and their system's were made at or after this time. */
	observedSince: Date;
	limit: number;
	/** Start after this Site, the last of the previous page. */
	after?: SitePageEnd;
}

const { position, ...systemColumns } = getTableColumns(systems);
const supporter = alias(systems, 'supporter');

/**
 * Sites within `maxDistanceLy` of `from` that were, like their system, observed since
 * `observedSince`, nearest first, a page of `limit` at a time.
 */
export async function sitesWithin(
	db: Database,
	{ sites, from, maxDistanceLy, observedSince, limit, after }: SitesWithinOptions
): Promise<SiteRow[]> {
	const origin = sql`ST_MakePoint(${from.x}::float8, ${from.y}::float8, ${from.z}::float8)`;
	const distanceLy = sql`ST_3DDistance(${systems.position}, ${origin})`;
	const possibleSupportingSystems = sql<RawPossibleSupportingSystem[]>`(
		SELECT coalesce(jsonb_agg(jsonb_build_object(
			'power', ${supporter.controllingPower},
			'state', ${supporter.powerplayState},
			'distanceLy', ST_3DDistance(${supporter.position}, ${systems.position}),
			'observedAt', ${supporter.observedAt}
		)), '[]'::jsonb)
		FROM ${systems} AS supporter
		WHERE ${systems.powerplayState} = 'Unoccupied'
			AND ${supporter.powerplayState} IN ('Fortified', 'Stronghold')
			AND ${supporter.observedAt} >= ${observedSince.toISOString()}::timestamptz
			AND ST_3DDWithin(${supporter.position}, ${systems.position}, ${MAX_SUPPORTING_RANGE_LY}::float8)
	)`;
	const source =
		'signals' in sites
			? {
					table: signals,
					id: signals.id,
					systemId64: signals.systemId64,
					kind: signals.kind,
					name: signals.name,
					observedAt: signals.observedAt,
					wanted: inArray(signals.kind, [...sites.signals])
				}
			: {
					table: stations,
					id: stations.id,
					systemId64: stations.systemId64,
					kind: sql<SiteKind>`'station'`,
					name: stations.name,
					observedAt: stations.observedAt,
					wanted: inArray(stations.type, [...sites.stationTypes])
				};
	const conditions: SQL[] = [
		source.wanted,
		// ST_3DDWithin, unlike a comparison on ST_3DDistance, can use the n-D spatial index.
		sql`ST_3DDWithin(${systems.position}, ${origin}, ${maxDistanceLy}::float8)`,
		gte(source.observedAt, observedSince),
		gte(systems.observedAt, observedSince)
	];
	if (after !== undefined) {
		conditions.push(
			sql`(${distanceLy}, ${source.id}) > (${after.distanceLy}::float8, ${after.id})`
		);
	}

	const rows = await db
		.select({
			site: { id: source.id, kind: source.kind, name: source.name, observedAt: source.observedAt },
			system: systemColumns,
			distanceLy: distanceLy.mapWith(Number),
			possibleSupportingSystems
		})
		.from(source.table)
		.innerJoin(systems, eq(source.systemId64, systems.id64))
		.where(and(...conditions))
		.orderBy(distanceLy, source.id)
		.limit(limit);

	return rows.map(({ site, system, distanceLy, possibleSupportingSystems }) => ({
		...site,
		system,
		distanceLy,
		possibleSupportingSystems: possibleSupportingSystems.map((s) => ({
			...s,
			observedAt: new Date(s.observedAt)
		}))
	}));
}

/** A possible Supporting System as `jsonb_build_object` gives it, with its time as text. */
type RawPossibleSupportingSystem = Omit<PossibleSupportingSystem, 'observedAt'> & {
	observedAt: string;
};
