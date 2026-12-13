import { describe, expect, it } from 'vitest';
import { createApiClient } from './client.ts';

const SOL = { name: 'Sol', x: 0, y: 0, z: 0 };

/** A `fetch` that answers from a table of paths and records what it was asked. */
function fakeFetch(answers: Record<string, Response | 'unreachable'>) {
	const urls: string[] = [];
	const fetch = (input: string | URL | Request): Promise<Response> => {
		const url = new URL(input instanceof Request ? input.url : input);
		urls.push(url.toString());
		const answer = answers[url.pathname + url.search];
		if (answer === 'unreachable') return Promise.reject(new TypeError('Failed to fetch'));
		return Promise.resolve(answer ?? new Response('{}', { status: 500 }));
	};
	return { fetch, urls };
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe('suggestSystems', () => {
	it('asks for the prefix and returns valid suggestions', async () => {
		const { fetch, urls } = fakeFetch({ '/systems?q=Sol+a': json([SOL, { name: 'Bad' }]) });
		const api = createApiClient('http://api.test/', fetch);
		await expect(api.suggestSystems('Sol a')).resolves.toEqual([SOL]);
		expect(urls).toEqual(['http://api.test/systems?q=Sol+a']);
	});

	it('returns nothing when the API cannot be reached or answers with an error', async () => {
		const down = createApiClient(
			'http://api.test',
			fakeFetch({ '/systems?q=Sol': 'unreachable' }).fetch
		);
		await expect(down.suggestSystems('Sol')).resolves.toEqual([]);
		const failing = createApiClient('http://api.test', fakeFetch({}).fetch);
		await expect(failing.suggestSystems('Sol')).resolves.toEqual([]);
	});
});

describe('resolveSystem', () => {
	it('returns the resolved system, with the name escaped in the path', async () => {
		const { fetch, urls } = fakeFetch({
			'/systems/HIP%2058832%2F1': json({ ...SOL, name: 'HIP 58832/1' })
		});
		const api = createApiClient('http://api.test', fetch);
		await expect(api.resolveSystem('HIP 58832/1')).resolves.toEqual({
			ok: true,
			system: { ...SOL, name: 'HIP 58832/1' }
		});
		expect(urls).toEqual(['http://api.test/systems/HIP%2058832%2F1']);
	});

	it.each<[string, Response | 'unreachable', string]>([
		['a 404', json({ error: 'No system has that name' }, 404), 'not-found'],
		['a 502', json({ error: 'EDSM and Spansh could not be reached' }, 502), 'unreachable'],
		['a network failure', 'unreachable', 'unreachable'],
		['an invalid body', json({ name: 'Sol' }), 'unreachable']
	])('reports %s', async (_, answer, reason) => {
		const api = createApiClient('http://api.test', fakeFetch({ '/systems/Sol': answer }).fetch);
		await expect(api.resolveSystem('Sol')).resolves.toEqual({ ok: false, reason });
	});
});
