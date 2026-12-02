import { sql } from 'drizzle-orm';
import type { Database } from './client.ts';
import type { NamedPosition } from './queries.ts';
import { referenceSystems } from './schema.ts';

/** A system we don't store, as EDSM or Spansh resolved it. */
export type ResolvedReferenceSystem = typeof referenceSystems.$inferInsert;

/** The cached Reference System named `name` in any case, if it was resolved before. */
export async function cachedReferenceSystem(
	db: Database,
	name: string
): Promise<NamedPosition | undefined> {
	const [found] = await db
		.select({
			name: referenceSystems.name,
			x: referenceSystems.x,
			y: referenceSystems.y,
			z: referenceSystems.z
		})
		.from(referenceSystems)
		.where(sql`lower(${referenceSystems.name}) = ${name.toLowerCase()}`);
	return found;
}

/** Caches a resolved Reference System; one already cached under the same name is kept. */
export async function cacheReferenceSystem(
	db: Database,
	system: ResolvedReferenceSystem
): Promise<void> {
	await db.insert(referenceSystems).values(system).onConflictDoNothing();
}
