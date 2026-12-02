import { startTestDatabase, type TestDatabase } from '@punya/db/testing';
import { eddnMessageHandler, ingestEddnMessage } from '@punya/listener';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app.ts';

const NOW = new Date('2026-12-02T18:00:00Z');

/** An FSDJump into a populated Unoccupied system, as a Live client sends it over EDDN. */
function fsdJump(name: string, id64: number, [x, y, z]: [number, number, number]): string {
	const timestamp = '2026-12-02T17:00:00Z';
	return JSON.stringify({
		$schemaRef: 'https://eddn.edcd.io/schemas/journal/1',
		header: { uploaderID: 'test', gameversion: '4.4.2.1', gatewayTimestamp: timestamp },
		message: {
			timestamp,
			event: 'FSDJump',
			StarSystem: name,
			SystemAddress: id64,
			StarPos: [x, y, z],
			Population: 1000
		}
	});
}

type Answer = Response | 'unreachable';

/**
 * Stands in for EDSM and Spansh at the HTTP boundary, answering each by system name; a name it
 * has no answer for, the service doesn't know. Records the requests it gets.
 */
class OutsideServices {
	readonly requests: string[] = [];

	private readonly answers: {
		edsm?: Record<string, Answer>;
		/** Spansh's exact system search, by the name searched for. */
		spanshSearch?: Record<string, Answer>;
		/** Spansh's loose system name search, by the query. */
		spanshNames?: Record<string, Answer>;
	};

	constructor(answers: OutsideServices['answers'] = {}) {
		this.answers = answers;
	}

	readonly fetch = (input: string | URL | Request, init?: RequestInit): Promise<Response> =>
		new Promise((resolve) => resolve(this.respond(input, init)));

	private respond(input: string | URL | Request, init?: RequestInit): Response {
		const url = new URL(input instanceof Request ? input.url : input);
		this.requests.push(url.toString());
		if (url.origin === 'https://www.edsm.net' && url.pathname === '/api-v1/system') {
			return this.answer(this.answers.edsm?.[url.searchParams.get('systemName') ?? ''], []);
		}
		if (url.origin === 'https://spansh.co.uk' && url.pathname === '/api/systems/search') {
			if (typeof init?.body !== 'string') throw new Error('Expected a JSON search body');
			const search = JSON.parse(init.body) as {
				filters: { name: { value: string[] } };
			};
			const [name = ''] = search.filters.name.value;
			return this.answer(this.answers.spanshSearch?.[name], { count: 0, results: [] });
		}
		if (
			url.origin === 'https://spansh.co.uk' &&
			url.pathname === '/api/systems/field_values/system_names'
		) {
			const answer = this.answers.spanshNames?.[url.searchParams.get('q') ?? ''];
			return this.answer(answer, { min_max: [], values: [] });
		}
		throw new Error(`Unexpected request to ${url.toString()}`);
	}

	private answer(answer: Answer | undefined, unknown: unknown): Response {
		if (answer === 'unreachable') throw new TypeError('fetch failed');
		return answer ?? Response.json(unknown);
	}
}

/** EDSM's answer for a system it knows, with coordinates. */
function edsmSystem(name: string, [x, y, z]: [number, number, number]): Response {
	return Response.json({ name, coords: { x, y, z }, coordsLocked: true });
}

/** Spansh's answer to an exact system search that found the system. */
function spanshSearchResult(name: string, [x, y, z]: [number, number, number]): Response {
	return Response.json({ count: 1, results: [{ id64: 1000, name, x, y, z }] });
}

/** Spansh's answer to a loose name search: every system it matched, which can be loose matches. */
function spanshSystems(...found: [string, [number, number, number]][]): Response {
	return Response.json({
		min_max: found.map(([name, [x, y, z]], i) => ({ id64: 1000 + i, name, x, y, z })),
		values: found.map(([name]) => name)
	});
}

/** Cloudflare may serve a response for 2 minutes; browsers check back every time. */
const CACHED = 'public, max-age=0, s-maxage=120';

const HOUR_MS = 60 * 60 * 1000;

describe('the API', () => {
	let testDb: TestDatabase;

	beforeAll(async () => {
		testDb = await startTestDatabase();
	});

	afterAll(() => testDb?.stop());

	/** The API, with EDSM and Spansh answered by `services` instead of the real ones. */
	function app(services: OutsideServices = new OutsideServices(), now = NOW) {
		return createApp({ db: testDb.db, now: () => now, fetch: services.fetch });
	}

	describe('GET /health', () => {
		it('reports that no EDDN message has arrived yet, uncached', async () => {
			const response = await app().request('/health');

			expect(response.status).toBe(200);
			expect(response.headers.get('cache-control')).toBe('no-store');
			expect(await response.json()).toEqual({
				lastEddnMessageAt: null,
				secondsSinceLastEddnMessage: null
			});
		});

		it('reports how long ago the last EDDN message arrived', async () => {
			await eddnMessageHandler(testDb.db)(
				'{"not":"an EDDN message"}',
				new Date('2026-12-02T17:52:30Z')
			);

			const response = await app().request('/health');

			expect(await response.json()).toEqual({
				lastEddnMessageAt: '2026-12-02T17:52:30.000Z',
				secondsSinceLastEddnMessage: 450
			});
		});
	});

	describe('GET /systems?q= (autocomplete)', () => {
		beforeAll(async () => {
			for (const message of [
				fsdJump('LHS 1228', 7267755566497, [-10.0625, -69.375, -17.21875]),
				fsdJump('LHS 20', 2869709941137, [11.1875, -37.375, -31.84375]),
				fsdJump('LHS 2088', 5068732442017, [-37.6875, 3.5, -54.9375]),
				fsdJump('Lave', 3932277478114, [75.75, 48.75, 70.75]),
				fsdJump('Sol', 10477373803, [0, 0, 0])
			]) {
				await ingestEddnMessage(testDb.db, message);
			}
		});

		it('suggests stored systems whose name starts with the query, in any case, shortest first', async () => {
			const response = await app().request('/systems?q=lhs%202');

			expect(response.status).toBe(200);
			expect(await response.json()).toEqual([
				{ name: 'LHS 20', x: 11.1875, y: -37.375, z: -31.84375 },
				{ name: 'LHS 2088', x: -37.6875, y: 3.5, z: -54.9375 }
			]);
		});

		it('lets Cloudflare cache suggestions for about 2 minutes', async () => {
			const response = await app().request('/systems?q=la');

			expect(response.headers.get('cache-control')).toBe(CACHED);
			expect(await response.json()).toEqual([{ name: 'Lave', x: 75.75, y: 48.75, z: 70.75 }]);
		});

		it('treats LIKE wildcards in the query as plain characters', async () => {
			const response = await app().request('/systems?q=l%25');

			expect(await response.json()).toEqual([]);
		});

		it('rejects a missing or blank query', async () => {
			expect((await app().request('/systems')).status).toBe(400);
			expect((await app().request('/systems?q=%20')).status).toBe(400);
		});
	});

	describe('GET /systems/{name} (Reference System resolution)', () => {
		it('resolves a stored system by its exact name, in any case, without asking EDSM or Spansh', async () => {
			const services = new OutsideServices();

			const response = await app(services).request('/systems/lhs%201228');

			expect(response.status).toBe(200);
			expect(response.headers.get('cache-control')).toBe(CACHED);
			expect(await response.json()).toEqual({
				name: 'LHS 1228',
				x: -10.0625,
				y: -69.375,
				z: -17.21875
			});
			expect(services.requests).toEqual([]);
		});

		it('resolves a system we do not store through EDSM once, then from its cache', async () => {
			const edsm = new OutsideServices({
				edsm: { colonia: edsmSystem('Colonia', [-9530.5, -910.28125, 19808.125]) }
			});
			const colonia = { name: 'Colonia', x: -9530.5, y: -910.28125, z: 19808.125 };

			const first = await app(edsm).request('/systems/colonia');

			expect(first.status).toBe(200);
			expect(first.headers.get('cache-control')).toBe(CACHED);
			expect(await first.json()).toEqual(colonia);

			const offline = new OutsideServices({ edsm: { COLONIA: 'unreachable' } });
			const again = await app(offline).request('/systems/COLONIA');

			expect(await again.json()).toEqual(colonia);
			expect(offline.requests).toEqual([]);
		});

		it('resolves through Spansh, by its match in any case among loose ones, a system EDSM does not know', async () => {
			const services = new OutsideServices({
				spanshNames: {
					'col 97 sector bc-l c8-3': spanshSystems(
						['Col 97 Sector XE-P c6-3', [1058.71875, -19.59375, -1819.1875]],
						['Col 97 Sector BC-L c8-3', [687.375, -140.4375, -1725.25]]
					)
				}
			});

			const response = await app(services).request('/systems/col%2097%20sector%20bc-l%20c8-3');

			expect(response.status).toBe(200);
			expect(await response.json()).toEqual({
				name: 'Col 97 Sector BC-L c8-3',
				x: 687.375,
				y: -140.4375,
				z: -1725.25
			});

			const offline = new OutsideServices({ edsm: { 'Col 97 Sector BC-L c8-3': 'unreachable' } });
			const again = await app(offline).request('/systems/Col%2097%20Sector%20BC-L%20c8-3');
			expect(again.status).toBe(200);
			expect(offline.requests).toEqual([]);
		});

		it("resolves through Spansh's exact search a system EDSM does not know, even when many names start with it", async () => {
			const services = new OutsideServices({
				spanshSearch: {
					'Col 285 Sector AH-Z a57-1': spanshSearchResult(
						'Col 285 Sector AH-Z a57-1',
						[-43.75, -26.03125, 268.59375]
					)
				}
			});

			const response = await app(services).request('/systems/Col%20285%20Sector%20AH-Z%20a57-1');

			expect(response.status).toBe(200);
			expect(await response.json()).toEqual({
				name: 'Col 285 Sector AH-Z a57-1',
				x: -43.75,
				y: -26.03125,
				z: 268.59375
			});
		});

		it('answers 404 for a name neither EDSM nor Spansh knows exactly', async () => {
			const services = new OutsideServices({
				spanshNames: {
					'Col 97': spanshSystems(['Col 97 Sector XE-P c6-3', [1058.71875, -19.59375, -1819.1875]])
				}
			});

			const response = await app(services).request('/systems/Col%2097');

			expect(response.status).toBe(404);
			expect(response.headers.get('cache-control')).toBe(CACHED);
		});

		it('remembers for a day that no source knows a name, then asks again', async () => {
			const services = new OutsideServices();

			const first = await app(services).request('/systems/Nowhere%20Prime');
			const asked = services.requests.length;
			const later = await app(services, new Date(NOW.getTime() + 23 * HOUR_MS)).request(
				'/systems/NOWHERE%20PRIME'
			);

			expect(first.status).toBe(404);
			expect(asked).toBeGreaterThan(0);
			expect(later.status).toBe(404);
			expect(later.headers.get('cache-control')).toBe(CACHED);
			expect(services.requests).toHaveLength(asked);

			const discovered = new OutsideServices({
				edsm: { 'Nowhere Prime': edsmSystem('Nowhere Prime', [1, 2, 3]) }
			});
			const nextDay = await app(discovered, new Date(NOW.getTime() + 25 * HOUR_MS)).request(
				'/systems/Nowhere%20Prime'
			);

			expect(nextDay.status).toBe(200);
			expect(await nextDay.json()).toEqual({ name: 'Nowhere Prime', x: 1, y: 2, z: 3 });
		});

		it('falls back on Spansh when EDSM fails', async () => {
			const services = new OutsideServices({
				edsm: { 'Sagittarius A*': new Response('Bad gateway', { status: 502 }) },
				spanshSearch: {
					'Sagittarius A*': spanshSearchResult('Sagittarius A*', [25.21875, -20.90625, 25899.96875])
				}
			});

			const response = await app(services).request('/systems/Sagittarius%20A*');

			expect(response.status).toBe(200);
			expect(await response.json()).toEqual({
				name: 'Sagittarius A*',
				x: 25.21875,
				y: -20.90625,
				z: 25899.96875
			});
		});

		it('answers 502, uncached, when a source fails and none knows the name, then asks again', async () => {
			const failing = new OutsideServices({
				edsm: { 'Beagle Point': 'unreachable' },
				spanshSearch: { 'Beagle Point': new Response('{"error":', { status: 200 }) }
			});

			const response = await app(failing).request('/systems/Beagle%20Point');

			expect(response.status).toBe(502);
			expect(response.headers.get('cache-control')).toBe('no-store');

			const recovered = new OutsideServices({
				edsm: { 'Beagle Point': edsmSystem('Beagle Point', [-1111.5625, -134.21875, 65269.75]) }
			});
			const again = await app(recovered).request('/systems/Beagle%20Point');

			expect(again.status).toBe(200);
			expect(recovered.requests).toHaveLength(1);
		});
	});
});
