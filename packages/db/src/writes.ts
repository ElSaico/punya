import { and, eq, gt, gte, inArray, isNull, lt, or, SQL, sql } from 'drizzle-orm';
import { toSnakeCase } from 'drizzle-orm/casing';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Database } from './client.ts';
import {
	cycles,
	eddnStatus,
	hotspots,
	marketCommodities,
	marketSnapshots,
	rings,
	signals,
	stations,
	systems
} from './schema.ts';

/**
 * A system as a source observed it. Stronghold Carrier presence is left out: it's observed on its
 * own, as a `StrongholdCarrierObservation`.
 */
export type SystemObservation = Omit<
	typeof systems.$inferInsert,
	'position' | 'strongholdCarrier' | 'strongholdCarrierObservedAt'
>;

/** Whether a Stronghold Carrier was seen in a stored system, or seen to be absent from it. */
export interface StrongholdCarrierObservation {
	systemId64: bigint;
	present: boolean;
	observedAt: Date;
}

export type StationObservation = typeof stations.$inferInsert;

export type RingObservation = typeof rings.$inferInsert;

export type HotspotObservation = typeof hotspots.$inferInsert;

export type SignalObservation = Omit<typeof signals.$inferInsert, 'id'>;

/** A station's whole market at one moment; it replaces the stored one as a whole. */
export interface MarketObservation {
	stationId: number;
	observedAt: Date;
	commodities: readonly Omit<typeof marketCommodities.$inferInsert, 'stationId'>[];
}

/**
 * A system's arrival list: the FSS signals the game lists on arrival, which name every signal in
 * the system at `observedAt`. Stored signals observed earlier that it leaves out have gone.
 */
export interface ArrivalListObservation {
	systemId64: bigint;
	observedAt: Date;
}

/** Rows per insert, so the widest table (systems) stays under Postgres's 65,535 bind parameters. */
const ROWS_PER_INSERT = 4000;

/**
 * Records observed together, such as one Spansh line or one EDDN message. A record in a system we
 * don't store, such as a fleet carrier in an unpopulated system, is skipped, as is a market of a
 * station we don't store and a hotspot in a ring we don't store.
 */
export interface Observations {
	systems?: readonly SystemObservation[];
	stations?: readonly StationObservation[];
	markets?: readonly MarketObservation[];
	rings?: readonly RingObservation[];
	hotspots?: readonly HotspotObservation[];
	/** Written after `arrivalLists`, so the signals of an arrival list are kept. */
	signals?: readonly SignalObservation[];
	arrivalLists?: readonly ArrivalListObservation[];
	strongholdCarriers?: readonly StrongholdCarrierObservation[];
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
		const storedSystems = await storedKeys(tx, systems, systems.id64, [
			...(observations.stations ?? []).map((s) => s.systemId64),
			...(observations.rings ?? []).map((r) => r.systemId64),
			...(observations.signals ?? []).map((s) => s.systemId64)
		]);
		const inStoredSystem = <T extends { systemId64: bigint }>(rows: readonly T[] = []) =>
			rows.filter((row) => storedSystems.has(row.systemId64));

		await upsertNewer(
			tx,
			stations,
			stations.id,
			newestByKey(inStoredSystem(observations.stations), (s) => s.id),
			['systemId64', 'name', 'type', 'landingPad', 'services', 'distanceToArrivalLs']
		);
		await writeMarkets(tx, observations.markets ?? []);

		await upsertNewer(
			tx,
			rings,
			[rings.systemId64, rings.name],
			newestByKey(inStoredSystem(observations.rings), (r) => ringKey(r.systemId64, r.name)),
			['type', 'distanceToArrivalLs']
		);
		const hotspotRows = observations.hotspots ?? [];
		const storedRings = await storedKeys(
			tx,
			rings,
			RING_KEY,
			hotspotRows.map((h) => ringKey(h.systemId64, h.ringName))
		);
		await upsertNewer(
			tx,
			hotspots,
			[hotspots.systemId64, hotspots.ringName, hotspots.commodity],
			newestByKey(
				hotspotRows.filter((h) => storedRings.has(ringKey(h.systemId64, h.ringName))),
				(h) => `${h.systemId64}/${h.ringName}/${h.commodity}`
			),
			['count']
		);

		for (const list of observations.arrivalLists ?? []) {
			await tx
				.delete(signals)
				.where(
					and(eq(signals.systemId64, list.systemId64), lt(signals.observedAt, list.observedAt))
				);
		}
		await upsertNewer(
			tx,
			signals,
			[signals.systemId64, signals.kind, signals.name],
			newestByKey(
				inStoredSystem(observations.signals),
				(s) => `${s.systemId64}/${s.kind}/${s.name}`
			),
			[]
		);

		// One at a time, in order, so the rule below also settles observations in the same batch.
		for (const carrier of observations.strongholdCarriers ?? []) {
			await tx
				.update(systems)
				.set({
					strongholdCarrier: carrier.present,
					strongholdCarrierObservedAt: carrier.observedAt
				})
				.where(
					and(
						eq(systems.id64, carrier.systemId64),
						or(
							isNull(systems.strongholdCarrierObservedAt),
							lt(systems.strongholdCarrierObservedAt, carrier.observedAt),
							// Presence wins a tie: the game can split one arrival's signals over several
							// messages, so a list without the carrier may be only part of what was seen.
							carrier.present
								? eq(systems.strongholdCarrierObservedAt, carrier.observedAt)
								: undefined
						)
					)
				);
		}
	});
}

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

/** Replaces each stored station's market with a newer one; markets of stations not stored are skipped. */
async function writeMarkets(
	tx: Transaction,
	observed: readonly MarketObservation[]
): Promise<void> {
	const storedStations = await storedKeys(
		tx,
		stations,
		stations.id,
		observed.map((m) => m.stationId)
	);
	const marketRows = newestByKey(
		observed.filter((m) => storedStations.has(m.stationId)),
		(m) => m.stationId
	);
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
		if (replacedIds.size === 0) continue;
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

/** Which of `keys` are stored in `table`, as `key` reads them, so records in rows we don't store are skipped. */
async function storedKeys<K>(
	tx: Transaction,
	table: PgTable,
	key: PgColumn | SQL<K>,
	keys: readonly K[]
): Promise<Set<K>> {
	const unique = [...new Set(keys)];
	if (unique.length === 0) return new Set();
	const among = key instanceof SQL ? inArray(key, unique) : inArray(key, unique);
	const rows = await tx.selectDistinct({ key }).from(table).where(among);
	return new Set(rows.map((r) => r.key as K));
}

/** A ring's key: its system and name, as `RING_KEY` reads it in SQL. */
function ringKey(systemId64: bigint, name: string): string {
	return `${systemId64}/${name}`;
}

const RING_KEY = sql<string>`${rings.systemId64}::text || '/' || ${rings.name}`;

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

/** When the current Cycle and the one before it were scheduled to start. */
export interface ScheduledCycleStarts {
	current: Date;
	previous: Date;
}

/**
 * Records the current Cycle's start at `system.observedAt` when `system`, about to be written, is
 * the first observation to show it: its per-Cycle totals are lower than the stored ones, and no
 * start at or after the scheduled one is recorded yet. Totals only grow within a Cycle, so a drop
 * means a reset; the tick can run late, so the schedule alone can't tell.
 *
 * The stored totals count only if observed since the previous Cycle started, which is the later of
 * its scheduled start and its latest recorded one: a drop from totals stored earlier could be that
 * Cycle's own reset. Totals stored after the current Cycle's scheduled start count too, as a late
 * tick leaves them unreset.
 */
export async function recordCycleStartOnReset(
	db: Database,
	system: SystemObservation,
	scheduled: ScheduledCycleStarts
): Promise<void> {
	const { id64, reinforcement, undermining, observedAt } = system;
	if (reinforcement == null || undermining == null) return;
	const at = timestamp(observedAt);
	const previousStart = sql`greatest(${timestamp(scheduled.previous)}, (select max(${cycles.startedAt}) from ${cycles}))`;
	const resetSystem = db
		.select({ id64: systems.id64 })
		.from(systems)
		.where(
			and(
				eq(systems.id64, id64),
				or(gt(systems.reinforcement, reinforcement), gt(systems.undermining, undermining)),
				gte(systems.observedAt, previousStart),
				lt(systems.observedAt, observedAt)
			)
		);
	await db.execute(sql`
		insert into ${cycles} (${sql.identifier('started_at')}, ${sql.identifier('observed_at')})
		select ${at}, ${at}
		where not exists (
			select 1 from ${cycles} where ${cycles.startedAt} >= ${timestamp(scheduled.current)}
		)
		and exists (${resetSystem})
		on conflict do nothing
	`);
}

function timestamp(date: Date): SQL {
	return sql`${date.toISOString()}::timestamptz`;
}

/**
 * Records that an EDDN message was received at `receivedAt`, unless a later one is recorded. Every
 * call writes, so the caller throttles it.
 */
export async function recordEddnMessage(db: Database, receivedAt: Date): Promise<void> {
	await db
		.insert(eddnStatus)
		.values({ lastMessageAt: receivedAt })
		.onConflictDoUpdate({
			target: eddnStatus.id,
			set: fromExcluded(['lastMessageAt']),
			setWhere: sql`${eddnStatus.lastMessageAt} < excluded.last_message_at`
		});
}
