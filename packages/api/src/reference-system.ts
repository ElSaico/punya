import {
	cachedReferenceSystem,
	cacheReferenceSystem,
	recordUnknownSystemName,
	systemNamed,
	wasUnknownSince,
	type Database,
	type NamedPosition,
	type ResolvedReferenceSystem
} from '@punya/db';

/**
 * What resolving a name gave: the system, that no source knows it, or that a source failed and
 * none of the others knows it.
 */
export type ReferenceSystemResolution = NamedPosition | 'unknown' | 'unavailable';

export interface ResolveOptions {
	fetch: typeof fetch;
	now: () => Date;
}

/** How long an outside source may take to answer. */
const SOURCE_TIMEOUT_MS = 5000;

/**
 * How long a name no source knew is answered as unknown before asking again, as new systems get
 * discovered.
 */
const UNKNOWN_NAME_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * The system named `name`, in any case, for a Reference System: a stored system, else one resolved
 * before, else one EDSM or Spansh resolves now, which is then cached. A name no source knew is
 * answered as unknown, without asking again, for a day.
 */
export async function resolveReferenceSystem(
	db: Database,
	name: string,
	{ fetch, now }: ResolveOptions
): Promise<ReferenceSystemResolution> {
	const known = (await systemNamed(db, name)) ?? (await cachedReferenceSystem(db, name));
	if (known !== undefined) return known;
	if (await wasUnknownSince(db, name, new Date(now().getTime() - UNKNOWN_NAME_TTL_MS))) {
		return 'unknown';
	}
	const request: AskJson = (url, init) => requestJson(fetch, url, init);
	let failed = false;
	for (const [source, resolve] of SOURCES) {
		let resolved: NamedPosition | undefined;
		try {
			resolved = await resolve(name, request);
		} catch (error) {
			console.warn(`api: resolving "${name}" through ${source} failed:`, error);
			failed = true;
			continue;
		}
		if (resolved === undefined) continue;
		await cacheReferenceSystem(db, { ...resolved, source, resolvedAt: now() });
		return resolved;
	}
	if (failed) return 'unavailable';
	await recordUnknownSystemName(db, name, now());
	return 'unknown';
}

/** Asks an outside source for JSON; throws when it fails or answers with an error. */
type AskJson = (url: URL, init?: RequestInit) => Promise<unknown>;

/** Resolves a name through one outside source; throws when the source fails. */
type Source = (name: string, request: AskJson) => Promise<NamedPosition | undefined>;

async function requestJson(
	fetch: typeof globalThis.fetch,
	url: URL,
	init: RequestInit = {}
): Promise<unknown> {
	const response = await fetch(url, { ...init, signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS) });
	if (!response.ok) throw new Error(`${url.origin} answered ${response.status}`);
	return response.json();
}

/**
 * EDSM matches names in any case, answers `[]` for one it doesn't know, and leaves out coordinates
 * it doesn't know.
 */
const fromEdsm: Source = async (name, request) => {
	const url = new URL('https://www.edsm.net/api-v1/system');
	url.searchParams.set('systemName', name);
	url.searchParams.set('showCoordinates', '1');
	const body = await request(url);
	if (!isRecord(body) || typeof body.name !== 'string' || !isRecord(body.coords)) return undefined;
	return namedPosition(body.name, body.coords);
};

/**
 * Spansh's system search matches a list of names exactly, but only in the same case. Its name
 * autocomplete matches in any case, but loosely and only its first 20 or so matches, so it can miss
 * a name that starts many others; it is only asked when the exact search finds nothing.
 */
const fromSpansh: Source = async (name, request) =>
	(await spanshExactSearch(name, request)) ?? (await spanshNameSearch(name, request));

/** The outside sources, asked in this order; defined after them, as they are constants. */
const SOURCES: readonly (readonly [ResolvedReferenceSystem['source'], Source])[] = [
	['edsm', fromEdsm],
	['spansh', fromSpansh]
];

async function spanshExactSearch(
	name: string,
	request: AskJson
): Promise<NamedPosition | undefined> {
	const body = await request(new URL('https://spansh.co.uk/api/systems/search'), {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ filters: { name: { value: [name] } }, size: 1, page: 0 })
	});
	if (!isRecord(body) || !Array.isArray(body.results)) return undefined;
	return firstNamed(body.results, name);
}

async function spanshNameSearch(
	name: string,
	request: AskJson
): Promise<NamedPosition | undefined> {
	const url = new URL('https://spansh.co.uk/api/systems/field_values/system_names');
	url.searchParams.set('q', name);
	const body = await request(url);
	if (!isRecord(body) || !Array.isArray(body.min_max)) return undefined;
	return firstNamed(body.min_max, name);
}

/** The first of `found` named `name` in any case, with its coordinates. */
function firstNamed(found: unknown[], name: string): NamedPosition | undefined {
	for (const system of found) {
		if (!isRecord(system) || typeof system.name !== 'string') continue;
		if (system.name.toLowerCase() === name.toLowerCase()) return namedPosition(system.name, system);
	}
	return undefined;
}

function namedPosition(
	name: string,
	{ x, y, z }: Record<string, unknown>
): NamedPosition | undefined {
	if (typeof x !== 'number' || typeof y !== 'number' || typeof z !== 'number') return undefined;
	return { name, x, y, z };
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
