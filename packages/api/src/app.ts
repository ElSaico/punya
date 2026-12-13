import {
	lastEddnMessageAt,
	systemsStartingWith,
	type Database,
	type NamedPosition
} from '@punya/db';
import {
	normalisePower,
	SITE_ACTIVITIES,
	type ShipProfile,
	type SiteActivity
} from '@punya/domain';
import { Hono, type Context } from 'hono';
import { siteCors } from './cors.ts';
import { resolveReferenceSystem } from './reference-system.ts';
import { isServedRouteActivity, routeCandidates } from './route-opportunities.ts';
import { siteCandidates } from './site-opportunities.ts';

/**
 * Lets Cloudflare, which keys on the full query string, serve a response for about 2 minutes, while
 * browsers check back each time rather than hold their own copy that long.
 */
const CACHED = 'public, max-age=0, s-maxage=120';

/** The Data Age searched when `maxAge` is left out, in days. */
const DEFAULT_MAX_AGE_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

const LANDING_PADS: readonly ShipProfile['landingPad'][] = ['S', 'M', 'L'];

/** How many systems autocomplete suggests at most. */
const SUGGESTION_LIMIT = 10;

export interface AppOptions {
	db: Database;
	/** The current time; injectable for tests. */
	now?: () => Date;
	/** How EDSM and Spansh are reached; injectable for tests. */
	fetch?: typeof fetch;
	/** The site origins whose pages may read responses (REF-04); none by default. */
	allowedOrigins?: readonly string[];
}

/** The REST API, without a server: `main.ts` serves it, tests call `request` on it. */
export function createApp({
	db,
	now = () => new Date(),
	fetch = globalThis.fetch,
	allowedOrigins = []
}: AppOptions): Hono {
	const app = new Hono();
	app.use(siteCors(allowedOrigins));

	/**
	 * The Reference System named `name`, letting Cloudflare cache what follows; or the error response
	 * when no system has that name or the sources that could tell could not be reached.
	 */
	async function referenceSystemOr(c: Context, name: string): Promise<NamedPosition | Response> {
		const system = await resolveReferenceSystem(db, name, { fetch, now });
		if (system === 'unavailable') {
			c.header('Cache-Control', 'no-store');
			return c.json({ error: 'EDSM and Spansh could not be reached; try again later' }, 502);
		}
		c.header('Cache-Control', CACHED);
		if (system === 'unknown') return c.json({ error: 'No system has that name' }, 404);
		return system;
	}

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
		const system = await referenceSystemOr(c, c.req.param('name'));
		return system instanceof Response ? system : c.json(system);
	});

	app.get('/activities/:activity/opportunities', async (c) => {
		const activity = c.req.param('activity');
		if (!isSiteActivity(activity) && !isServedRouteActivity(activity)) {
			return c.json({ error: 'No Activity has that name' }, 404);
		}

		const pledgedPower = normalisePower(c.req.query('power') ?? '');
		if (pledgedPower === undefined) return c.json({ error: 'power must name a Power' }, 400);
		const maxDistanceLy = positiveNumber(c.req.query('maxDistance'));
		if (maxDistanceLy === undefined) {
			return c.json({ error: 'maxDistance must be a positive number of light years' }, 400);
		}
		const rawMaxAge = c.req.query('maxAge');
		const maxAgeDays = rawMaxAge === undefined ? DEFAULT_MAX_AGE_DAYS : positiveNumber(rawMaxAge);
		if (maxAgeDays === undefined) {
			return c.json({ error: 'maxAge must be a positive number of days' }, 400);
		}
		// No Site Activity needs docking, so for Sites the pad filters nothing.
		const pad = LANDING_PADS.find((size) => size === c.req.query('pad'));
		if (c.req.query('pad') !== undefined && pad === undefined) {
			return c.json({ error: 'pad must be S, M or L' }, 400);
		}
		const ref = c.req.query('ref')?.trim() ?? '';
		if (ref === '') return c.json({ error: 'ref must name the Reference System' }, 400);

		const referenceSystem = await referenceSystemOr(c, ref);
		if (referenceSystem instanceof Response) return referenceSystem;

		const search = {
			pledgedPower,
			from: referenceSystem,
			maxDistanceLy,
			observedSince: new Date(now().getTime() - maxAgeDays * DAY_MS)
		};
		const candidates = isSiteActivity(activity)
			? await siteCandidates(db, { ...search, activity })
			: await routeCandidates(db, { ...search, activity, ...(pad === undefined ? {} : { pad }) });
		return c.json({ referenceSystem, candidates });
	});

	return app;
}

function isSiteActivity(activity: string): activity is SiteActivity {
	return (SITE_ACTIVITIES as readonly string[]).includes(activity);
}

/** `raw` as a finite number above zero, if it is one. */
function positiveNumber(raw: string | undefined): number | undefined {
	if (raw === undefined || raw.trim() === '') return undefined;
	const value = Number(raw);
	return Number.isFinite(value) && value > 0 ? value : undefined;
}
