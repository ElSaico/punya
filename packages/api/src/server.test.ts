import { startTestDatabase, type TestDatabase } from '@punya/db/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startApi, type RunningApi } from './server.ts';

describe('startApi', () => {
	let testDb: TestDatabase;
	let api: RunningApi | undefined;

	beforeAll(async () => {
		testDb = await startTestDatabase({ migrated: false });
	});

	afterAll(async () => {
		await api?.close();
		await testDb?.stop();
	});

	it('migrates an empty database, then serves the API over HTTP', async () => {
		api = await startApi({ databaseUrl: testDb.url, port: 0 });

		const response = await fetch(new URL('/health', api.url));

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({
			lastEddnMessageAt: null,
			secondsSinceLastEddnMessage: null
		});
	});
});
