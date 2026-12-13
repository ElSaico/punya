/**
 * The browser's way to Punya's API. Responses are checked like any other untrusted input, and
 * failures come back as values, so the components can say what went wrong.
 */
import { parseReferenceSystem, type ReferenceSystem } from '../commander/settings.ts';

export type Resolution =
	{ ok: true; system: ReferenceSystem } | { ok: false; reason: 'not-found' | 'unreachable' };

export interface SystemLookup {
	/** Stored systems starting with `prefix` (REF-01); none when the API cannot answer. */
	suggestSystems(prefix: string, signal?: AbortSignal): Promise<ReferenceSystem[]>;
	/** The system with exactly this name, wherever it is (REF-02). */
	resolveSystem(name: string): Promise<Resolution>;
}

export function createApiClient(
	baseUrl: string,
	fetch: typeof globalThis.fetch = globalThis.fetch
): SystemLookup {
	const url = (path: string) => new URL(path, baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
	const get = (target: URL, signal?: AbortSignal) =>
		fetch(target, { headers: { Accept: 'application/json' }, ...(signal ? { signal } : {}) });

	return {
		async suggestSystems(prefix, signal) {
			const target = url('systems');
			target.searchParams.set('q', prefix);
			try {
				const response = await get(target, signal);
				if (!response.ok) return [];
				const body: unknown = await response.json();
				if (!Array.isArray(body)) return [];
				return body.flatMap((raw) => parseReferenceSystem(raw) ?? []);
			} catch {
				return [];
			}
		},

		async resolveSystem(name) {
			try {
				const response = await get(url(`systems/${encodeURIComponent(name)}`));
				if (response.status === 404) return { ok: false, reason: 'not-found' };
				if (!response.ok) return { ok: false, reason: 'unreachable' };
				const system = parseReferenceSystem(await response.json());
				return system === undefined ? { ok: false, reason: 'unreachable' } : { ok: true, system };
			} catch {
				return { ok: false, reason: 'unreachable' };
			}
		}
	};
}
