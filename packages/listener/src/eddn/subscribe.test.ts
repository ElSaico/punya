import { deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { Publisher } from 'zeromq';
import { subscribeToEddn } from './subscribe.ts';

describe('subscribeToEddn', () => {
	it('passes on each message the relay publishes, decompressed', async () => {
		const publisher = new Publisher();
		await publisher.bind('tcp://127.0.0.1:*');
		const url = publisher.lastEndpoint!;
		const message = '{"$schemaRef":"https://eddn.edcd.io/schemas/journal/1","message":{}}';

		const abort = new AbortController();
		const received = new Promise<string>((resolve) => {
			void subscribeToEddn(
				(json) => {
					resolve(json);
					abort.abort();
					return Promise.resolve();
				},
				{ url, signal: abort.signal }
			);
		});
		// A subscriber misses what is published before it has connected, so keep publishing.
		const publishing = setInterval(() => void publisher.send(deflateSync(message)), 50);

		try {
			expect(await received).toBe(message);
		} finally {
			clearInterval(publishing);
			publisher.close();
		}
	});
});
