import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { text } from 'node:stream/consumers';
import { createGunzip, gzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { downloadSpanshDump } from './download.ts';

const DUMP = '[\n\t{"id64":10477373803,"name":"Sol"}\n]\n';

describe('downloadSpanshDump', () => {
	let server: Server;
	let baseUrl: string;

	beforeAll(async () => {
		server = createServer((request, response) => {
			if (request.url !== '/galaxy_1day.json.gz') {
				response.writeHead(404).end();
				return;
			}
			response.writeHead(200, { 'content-type': 'application/octet-stream' });
			response.end(gzipSync(DUMP));
		});
		await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
		baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
	});

	afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

	it('streams the gzipped dump as served', async () => {
		const gzipped = await downloadSpanshDump(`${baseUrl}/galaxy_1day.json.gz`);

		expect(await text(gzipped.pipe(createGunzip()))).toBe(DUMP);
	});

	it('fails when the dump is missing', async () => {
		await expect(downloadSpanshDump(`${baseUrl}/missing.json.gz`)).rejects.toThrow(/404/);
	});
});
