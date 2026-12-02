import { and, eq, gte } from 'drizzle-orm';
import type { Database } from './client.ts';
import { namedInAnyCase, namedPositionOf, type NamedPosition } from './named-position.ts';
import { referenceSystems, unknownSystemNames } from './schema.ts';

/** A system we don't store, as EDSM or Spansh resolved it. */
export type ResolvedReferenceSystem = typeof referenceSystems.$inferInsert;

/** The cached Reference System named `name` in any case, if it was resolved before. */
export async function cachedReferenceSystem(
	db: Database,
	name: string
): Promise<NamedPosition | undefined> {
	const [found] = await db
		.select(namedPositionOf(referenceSystems))
		.from(referenceSystems)
		.where(namedInAnyCase(referenceSystems.name, name));
	return found;
}

/** Caches a resolved Reference System; one already cached under the same name is kept. */
export async function cacheReferenceSystem(
	db: Database,
	system: ResolvedReferenceSystem
): Promise<void> {
	await db.insert(referenceSystems).values(system).onConflictDoNothing();
}

/** Records that no outside source knew `name`, in any case, when asked at `checkedAt`. */
export async function recordUnknownSystemName(
	db: Database,
	name: string,
	checkedAt: Date
): Promise<void> {
	await db
		.insert(unknownSystemNames)
		.values({ name: name.toLowerCase(), checkedAt })
		.onConflictDoUpdate({ target: unknownSystemNames.name, set: { checkedAt } });
}

/** Whether no outside source knew `name`, in any case, when asked at or after `since`. */
export async function wasUnknownSince(db: Database, name: string, since: Date): Promise<boolean> {
	const [found] = await db
		.select({ name: unknownSystemNames.name })
		.from(unknownSystemNames)
		.where(
			and(eq(unknownSystemNames.name, name.toLowerCase()), gte(unknownSystemNames.checkedAt, since))
		);
	return found !== undefined;
}
