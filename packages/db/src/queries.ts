import { desc, getTableColumns, sql } from 'drizzle-orm';
import type { Database } from './client.ts';
import type { Position } from './position.ts';
import { cycles, eddnStatus, systems } from './schema.ts';

/** A stored system; `position` only exists for SQL, the coordinates are in `x`, `y` and `z`. */
export type SystemRow = Omit<typeof systems.$inferSelect, 'position'>;

const { position, ...systemColumns } = getTableColumns(systems);

/** Systems within `maxDistanceLy` of `point`, nearest first, each with its distance. */
export async function systemsWithin(
	db: Database,
	point: Position,
	maxDistanceLy: number
): Promise<(SystemRow & { distanceLy: number })[]> {
	const origin = sql`ST_MakePoint(${point.x}::float8, ${point.y}::float8, ${point.z}::float8)`;
	const distanceLy = sql`ST_3DDistance(${systems.position}, ${origin})`.mapWith(Number);
	return (
		db
			.select({ ...systemColumns, distanceLy })
			.from(systems)
			// ST_3DDWithin, unlike a comparison on ST_3DDistance, can use the n-D spatial index.
			.where(sql`ST_3DDWithin(${systems.position}, ${origin}, ${maxDistanceLy}::float8)`)
			.orderBy(distanceLy)
	);
}

/** Whether any system is stored, such as after a bootstrap. */
export async function hasSystems(db: Database): Promise<boolean> {
	const [stored] = await db.select({ id64: systems.id64 }).from(systems).limit(1);
	return stored !== undefined;
}

/** The latest observed Cycle start, if any. */
export async function latestCycleStart(db: Database): Promise<Date | undefined> {
	const [latest] = await db
		.select({ startedAt: cycles.startedAt })
		.from(cycles)
		.orderBy(desc(cycles.startedAt))
		.limit(1);
	return latest?.startedAt;
}

/** When the listener last received an EDDN message, if it ever has. */
export async function lastEddnMessageAt(db: Database): Promise<Date | undefined> {
	const [row] = await db.select({ at: eddnStatus.lastMessageAt }).from(eddnStatus);
	return row?.at;
}

/** A system's name and position: all a Reference System needs. */
export interface NamedPosition extends Position {
	name: string;
}

/** The stored system named `name` in any case, if any. */
export async function systemNamed(db: Database, name: string): Promise<NamedPosition | undefined> {
	const [found] = await db
		.select({ name: systems.name, x: systems.x, y: systems.y, z: systems.z })
		.from(systems)
		.where(sql`lower(${systems.name}) = ${name.toLowerCase()}`)
		.limit(1);
	return found;
}

/** Stored systems whose name starts with `prefix` in any case, shortest name first. */
export async function systemsNamedFrom(
	db: Database,
	prefix: string,
	limit: number
): Promise<NamedPosition[]> {
	const pattern = `${prefix.toLowerCase().replace(/[\\%_]/g, '\\$&')}%`;
	return db
		.select({ name: systems.name, x: systems.x, y: systems.y, z: systems.z })
		.from(systems)
		.where(sql`lower(${systems.name}) LIKE ${pattern}`)
		.orderBy(sql`length(${systems.name})`, systems.name)
		.limit(limit);
}
