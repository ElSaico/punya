import { lastEddnMessageAt, systemsStartingWith, type Database } from '@punya/db';
import { Hono } from 'hono';
import { resolveReferenceSystem } from './reference-system.ts';

/**
 * Lets Cloudflare, which keys on the full query string, serve a response for about 2 minutes, while
 * browsers check back each time rather than hold their own copy that long.
 */
const CACHED = 'public, max-age=0, s-maxage=120';

/** How many systems autocomplete suggests at most. */
const SUGGESTION_LIMIT = 10;

export interface AppOptions {
	db: Database;
	/** The current time; injectable for tests. */
	now?: () => Date;
	/** How EDSM and Spansh are reached; injectable for tests. */
	fetch?: typeof fetch;
}

/** The REST API, without a server: `main.ts` serves it, tests call `request` on it. */
export function createApp({
	db,
	now = () => new Date(),
	fetch = globalThis.fetch
}: AppOptions): Hono {
	const app = new Hono();

	app.get('/health', async (c) => {
		const at = await lastEddnMessageAt(db);
		c.header('Cache-Control', 'no-store');
		return c.json({
			lastEddnMessageAt: at?.toISOString() ?? null,
			secondsSinceLastEddnMessage:
				at === undefined ? null : Math.floor((now().getTime() - at.getTime()) / 1000)
		});
	});

	app.get('/systems', async (c) => {
		const query = c.req.query('q')?.trim() ?? '';
		if (query === '') return c.json({ error: 'q must name the start of a system' }, 400);
		const suggestions = await systemsStartingWith(db, query, SUGGESTION_LIMIT);
		c.header('Cache-Control', CACHED);
		return c.json(suggestions);
	});

	app.get('/systems/:name', async (c) => {
		const system = await resolveReferenceSystem(db, c.req.param('name'), { fetch, now });
		if (system === 'unavailable') {
			c.header('Cache-Control', 'no-store');
			return c.json({ error: 'EDSM and Spansh could not be reached; try again later' }, 502);
		}
		c.header('Cache-Control', CACHED);
		if (system === 'unknown') return c.json({ error: 'No system has that name' }, 404);
		return c.json(system);
	});

	return app;
}
