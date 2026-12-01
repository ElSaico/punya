import { inArray, sql, type SQL } from 'drizzle-orm';
import { toSnakeCase } from 'drizzle-orm/casing';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Database } from './client.ts';
import {
	hotspots,
	marketCommodities,
	marketSnapshots,
	rings,
	stations,
	systems
} from './schema.ts';

/**
 * A system as a source observed it. `strongholdCarrier` is left out: only EDDN can tell it, so a
 * write never overwrites it.
 */
export type SystemObservation = Omit<typeof systems.$inferInsert, 'position' | 'strongholdCarrier'>;

export type StationObservation = typeof stations.$inferInsert;

export type RingObservation = typeof rings.$inferInsert;

export type HotspotObservation = typeof hotspots.$inferInsert;

/** A station's whole market at one moment; it replaces the stored one as a whole. */
export interface MarketObservation {
	stationId: number;
	observedAt: Date;
	commodities: readonly Omit<typeof marketCommodities.$inferInsert, 'stationId'>[];
}

/** Rows per insert, so the widest table (systems) stays under Postgres's 65,535 bind parameters. */
const ROWS_PER_INSERT = 4000;

/**
 * Records observed together, such as one Spansh line or one EDDN message. Every record must belong
 * to a system that is stored or in `systems`.
 */
export interface Observations {
	systems?: readonly SystemObservation[];
	stations?: readonly StationObservation[];
	/** Each for a station that is stored or in `stations`. */
	markets?: readonly MarketObservation[];
	rings?: readonly RingObservation[];
	/** Each in a ring that is stored or in `rings`. */
	hotspots?: readonly HotspotObservation[];
}

/**
 * Writes each record unless the stored one was observed at the same time or later, so replaying
 * old data never rolls anything back. Runs in one transaction.
 */
export async function writeObservations(db: Database, observations: Observations): Promise<void> {
	await db.transaction(async (tx) => {
		await upsertNewer(
			tx,
			systems,
			systems.id64,
			newestByKey(observations.systems ?? [], (s) => s.id64),
			[
				'name',
				'x',
				'y',
				'z',
				'powerplayState',
				'controllingPower',
				'powers',
				'stateProgress',
				'reinforcement',
				'undermining',
				'conflictProgress'
			]
		);
		await upsertNewer(
			tx,
			stations,
			stations.id,
			newestByKey(observations.stations ?? [], (s) => s.id),
			['systemId64', 'name', 'type', 'landingPad', 'services', 'distanceToArrivalLs']
		);

		const marketRows = newestByKey(observations.markets ?? [], (m) => m.stationId);
		for (const markets of chunks(marketRows, ROWS_PER_INSERT)) {
			const replaced = await tx
				.insert(marketSnapshots)
				.values(markets.map(({ stationId, observedAt }) => ({ stationId, observedAt })))
				.onConflictDoUpdate({
					target: marketSnapshots.stationId,
					set: fromExcluded(['observedAt']),
					setWhere: isNewer(marketSnapshots.observedAt)
				})
				.returning({ stationId: marketSnapshots.stationId });
			const replacedIds = new Set(replaced.map((r) => r.stationId));
			if (replacedIds.size > 0) {
				await tx
					.delete(marketCommodities)
					.where(inArray(marketCommodities.stationId, [...replacedIds]));
				const lines = markets
					.filter((m) => replacedIds.has(m.stationId))
					.flatMap((m) => m.commodities.map((line) => ({ ...line, stationId: m.stationId })));
				for (const chunk of chunks(lines, ROWS_PER_INSERT)) {
					await tx.insert(marketCommodities).values(chunk);
				}
			}
		}

		await upsertNewer(
			tx,
			rings,
			[rings.systemId64, rings.name],
			newestByKey(observations.rings ?? [], (r) => `${r.systemId64}/${r.name}`),
			['type', 'distanceToArrivalLs']
		);
		await upsertNewer(
			tx,
			hotspots,
			[hotspots.systemId64, hotspots.ringName, hotspots.commodity],
			newestByKey(
				observations.hotspots ?? [],
				(h) => `${h.systemId64}/${h.ringName}/${h.commodity}`
			),
			['count']
		);
	});
}

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

/** Inserts `rows`, replacing `columns` and `observedAt` of stored rows observed earlier. */
async function upsertNewer<T extends PgTable & { observedAt: PgColumn }>(
	tx: Transaction,
	table: T,
	target: PgColumn | PgColumn[],
	rows: readonly T['$inferInsert'][],
	columns: readonly (keyof T['$inferInsert'] & string)[]
): Promise<void> {
	for (const chunk of chunks(rows, ROWS_PER_INSERT)) {
		await tx
			.insert(table)
			.values(chunk)
			.onConflictDoUpdate({
				target,
				set: fromExcluded([...columns, 'observedAt']),
				setWhere: isNewer(table.observedAt)
			});
	}
}

/** One row per key, the latest observed, as an upsert may not touch the same row twice. */
function newestByKey<T extends { observedAt: Date }>(
	rows: readonly T[],
	key: (row: T) => unknown
): T[] {
	const newest = new Map<unknown, T>();
	for (const row of rows) {
		const k = key(row);
		const current = newest.get(k);
		if (current === undefined || row.observedAt > current.observedAt) newest.set(k, row);
	}
	return [...newest.values()];
}

function* chunks<T>(rows: readonly T[], size: number): Generator<T[]> {
	for (let i = 0; i < rows.length; i += size) yield rows.slice(i, i + size);
}

/** An upsert's `set` that takes each of `columns` from the row being inserted. */
function fromExcluded(columns: readonly string[]): Record<string, SQL> {
	return Object.fromEntries(
		columns.map((column) => [column, sql`excluded.${sql.identifier(toSnakeCase(column))}`])
	);
}

function isNewer(observedAt: PgColumn): SQL {
	return sql`excluded.observed_at > ${observedAt}`;
}
