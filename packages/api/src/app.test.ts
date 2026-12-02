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

	private readonly answers: { edsm?: Record<string, Answer>; spansh?: Record<string, Answer> };

	constructor(answers: OutsideServices['answers'] = {}) {
		this.answers = answers;
	}

	readonly fetch = (input: string | URL | Request): Promise<Response> =>
		new Promise((resolve) => resolve(this.respond(input)));

	private respond(input: string | URL | Request): Response {
		const url = new URL(input instanceof Request ? input.url : input);
		this.requests.push(url.toString());
		if (url.origin === 'https://www.edsm.net' && url.pathname === '/api-v1/system') {
			return this.answer(this.answers.edsm?.[url.searchParams.get('systemName') ?? ''], []);
		}
		if (
			url.origin === 'https://spansh.co.uk' &&
			url.pathname === '/api/systems/field_values/system_names'
		) {
			const answer = this.answers.spansh?.[url.searchParams.get('q') ?? ''];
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

/** Spansh's answer to a name search: every system it matched, which can be loose matches. */
function spanshSystems(...found: [string, [number, number, number]][]): Response {
	return Response.json({
		min_max: found.map(([name, [x, y, z]], i) => ({ id64: 1000 + i, name, x, y, z })),
		values: found.map(([name]) => name)
	});
}

describe('the API', () => {
	let testDb: TestDatabase;

	beforeAll(async () => {
		testDb = await startTestDatabase();
	});

	afterAll(() => testDb?.stop());

	/** The API, with EDSM and Spansh answered by `services` instead of the real ones. */
	function app(services: OutsideServices = new OutsideServices()) {
		return createApp({ db: testDb.db, now: () => NOW, fetch: services.fetch });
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

			expect(response.headers.get('cache-control')).toBe('public, max-age=120');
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
			expect(response.headers.get('cache-control')).toBe('public, max-age=120');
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
			expect(first.headers.get('cache-control')).toBe('public, max-age=120');
			expect(await first.json()).toEqual(colonia);

			const offline = new OutsideServices({ edsm: { COLONIA: 'unreachable' } });
			const again = await app(offline).request('/systems/COLONIA');

			expect(await again.json()).toEqual(colonia);
			expect(offline.requests).toEqual([]);
		});

		it('resolves through Spansh, by its exact match among loose ones, a system EDSM does not know', async () => {
			const services = new OutsideServices({
				spansh: {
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

		it('answers 404 for a name neither EDSM nor Spansh knows exactly', async () => {
			const services = new OutsideServices({
				spansh: {
					'Col 97': spanshSystems(['Col 97 Sector XE-P c6-3', [1058.71875, -19.59375, -1819.1875]])
				}
			});

			const response = await app(services).request('/systems/Col%2097');

			expect(response.status).toBe(404);
			expect(response.headers.get('cache-control')).toBe('public, max-age=120');
			expect(services.requests).toHaveLength(2);
		});

		it('falls back on Spansh when EDSM fails', async () => {
			const services = new OutsideServices({
				edsm: { 'Sagittarius A*': new Response('Bad gateway', { status: 502 }) },
				spansh: {
					'Sagittarius A*': spanshSystems(['Sagittarius A*', [25.21875, -20.90625, 25899.96875]])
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

		it('answers 502, uncached, when a source fails and none knows the name', async () => {
			const services = new OutsideServices({
				edsm: { Beagle: 'unreachable' },
				spansh: { Beagle: new Response('{"error":', { status: 200 }) }
			});

			const response = await app(services).request('/systems/Beagle');

			expect(response.status).toBe(502);
			expect(response.headers.get('cache-control')).toBe('no-store');
		});
	});
});
