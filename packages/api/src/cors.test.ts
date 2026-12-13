import type { Database } from '@punya/db';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.ts';
import { parseAllowedOrigins } from './cors.ts';

const SITE = 'https://punya.uk';
const OTHER = 'https://elsewhere.example';

/** These requests are answered before the database is reached, so none is needed. */
const db = {} as Database;

/** `GET /systems` without a query answers 400 at once: a cheap request that still runs the route. */
function get(origin: string, allowedOrigins?: readonly string[]): Promise<Response> {
	const app = createApp({ db, ...(allowedOrigins === undefined ? {} : { allowedOrigins }) });
	return Promise.resolve(app.request('/systems', { headers: { Origin: origin } }));
}

function preflight(origin: string, request: Record<string, string>): Promise<Response> {
	const app = createApp({ db, allowedOrigins: [SITE] });
	return Promise.resolve(
		app.request('/systems?q=Sol', {
			method: 'OPTIONS',
			headers: { Origin: origin, 'Access-Control-Request-Method': 'GET', ...request }
		})
	);
}

describe('cross-origin reads (REF-04)', () => {
	it('names an allowed origin in the response', async () => {
		const response = await get(SITE, [SITE]);
		expect(response.headers.get('Access-Control-Allow-Origin')).toBe(SITE);
		expect(response.headers.get('Vary')).toContain('Origin');
	});

	it('grants nothing to another origin', async () => {
		const response = await get(OTHER, [SITE]);
		expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
	});

	it('grants nothing when no origin is configured', async () => {
		const response = await get(SITE);
		expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
	});

	it('never allows credentials', async () => {
		const response = await preflight(SITE, {});
		expect(response.headers.get('Access-Control-Allow-Credentials')).toBeNull();
		expect((await get(SITE, [SITE])).headers.get('Access-Control-Allow-Credentials')).toBeNull();
	});

	it('allows GET alone in a preflight', async () => {
		const response = await preflight(SITE, { 'Access-Control-Request-Method': 'POST' });
		expect(response.headers.get('Access-Control-Allow-Methods')).toBe('GET');
	});

	it('does not echo the headers a preflight asks for', async () => {
		const response = await preflight(SITE, {
			'Access-Control-Request-Headers': 'X-Secret, Authorization'
		});
		expect(response.headers.get('Access-Control-Allow-Headers')).toBe('Accept');
	});
});

describe('parseAllowedOrigins', () => {
	it.each<[string | undefined, string[]]>([
		[undefined, []],
		['', []],
		[' https://punya.uk , http://localhost:5173 ,', ['https://punya.uk', 'http://localhost:5173']]
	])('reads %j', (raw, origins) => {
		expect(parseAllowedOrigins(raw)).toEqual(origins);
	});

	it.each(['punya.uk', 'https://punya.uk/', 'https://punya.uk/path', '*'])('refuses %j', (raw) => {
		expect(() => parseAllowedOrigins(raw)).toThrow('ALLOWED_ORIGINS');
	});
});
