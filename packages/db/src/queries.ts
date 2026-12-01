import { getTableColumns, sql } from 'drizzle-orm';
import type { Database } from './client.ts';
import type { Position } from './position.ts';
import { systems } from './schema.ts';

export type SystemRow = typeof systems.$inferSelect;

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
			.select({ ...getTableColumns(systems), distanceLy })
			.from(systems)
			// ST_3DDWithin, unlike a comparison on ST_3DDistance, can use the n-D spatial index.
			.where(sql`ST_3DDWithin(${systems.position}, ${origin}, ${maxDistanceLy}::float8)`)
			.orderBy(distanceLy)
	);
}
