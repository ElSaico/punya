import {
	cachedReferenceSystem,
	cacheReferenceSystem,
	systemNamed,
	type Database,
	type NamedPosition,
	type ResolvedReferenceSystem
} from '@punya/db';

/**
 * What resolving a name gave: the system, that no source knows it, or that a source failed and
 * none of the others knows it.
 */
export type Resolution = NamedPosition | 'unknown' | 'unavailable';

export interface ResolveOptions {
	fetch: typeof fetch;
	now: () => Date;
}

/** How long an outside source may take to answer. */
const SOURCE_TIMEOUT_MS = 5000;

/**
 * The system named `name`, in any case, for a Reference System: a stored system, else one resolved
 * before, else one EDSM or Spansh resolves now, which is then cached.
 */
export async function resolveReferenceSystem(
	db: Database,
	name: string,
	{ fetch, now }: ResolveOptions
): Promise<Resolution> {
	const known = (await systemNamed(db, name)) ?? (await cachedReferenceSystem(db, name));
	if (known !== undefined) return known;
	let failed = false;
	for (const [source, resolve] of SOURCES) {
		let resolved: NamedPosition | undefined;
		try {
			resolved = await resolve(name, (url) => getJson(fetch, url));
		} catch (error) {
			console.warn(`api: resolving "${name}" through ${source} failed:`, error);
			failed = true;
			continue;
		}
		if (resolved === undefined) continue;
		await cacheReferenceSystem(db, { ...resolved, source, resolvedAt: now() });
		return resolved;
	}
	return failed ? 'unavailable' : 'unknown';
}

/** Resolves a name through one outside source; throws when the source fails. */
type Source = (
	name: string,
	get: (url: URL) => Promise<unknown>
) => Promise<NamedPosition | undefined>;

/** The outside sources, asked in this order. */
const SOURCES: readonly (readonly [ResolvedReferenceSystem['source'], Source])[] = [
	['edsm', fromEdsm],
	['spansh', fromSpansh]
];

async function getJson(fetch: typeof globalThis.fetch, url: URL): Promise<unknown> {
	const response = await fetch(url, { signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS) });
	if (!response.ok) throw new Error(`${url.origin} answered ${response.status}`);
	return response.json();
}

/** EDSM answers `[]` for a name it doesn't know, and leaves out coordinates it doesn't know. */
async function fromEdsm(name: string, get: (url: URL) => Promise<unknown>) {
	const url = new URL('https://www.edsm.net/api-v1/system');
	url.searchParams.set('systemName', name);
	url.searchParams.set('showCoordinates', '1');
	const body = await get(url);
	if (!isRecord(body) || typeof body.name !== 'string' || !isRecord(body.coords)) return undefined;
	return namedPosition(body.name, body.coords);
}

/** Spansh's name search matches loosely, so only an exact match in any case counts. */
async function fromSpansh(name: string, get: (url: URL) => Promise<unknown>) {
	const url = new URL('https://spansh.co.uk/api/systems/field_values/system_names');
	url.searchParams.set('q', name);
	const body = await get(url);
	if (!isRecord(body) || !Array.isArray(body.min_max)) return undefined;
	for (const found of body.min_max as unknown[]) {
		if (!isRecord(found) || typeof found.name !== 'string') continue;
		if (found.name.toLowerCase() === name.toLowerCase()) return namedPosition(found.name, found);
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
