import type { AddressInfo } from 'node:net';
import { serve } from '@hono/node-server';
import { connect, migrate } from '@punya/db';
import { createApp } from './app.ts';

export interface ApiOptions {
	databaseUrl: string;
	/** The port to listen on; 0 picks a free one. */
	port: number;
}

export interface RunningApi {
	/** Where the API is listening, such as `http://localhost:3000`. */
	url: URL;
	close: () => Promise<void>;
}

/** Brings the database up to the latest schema, then serves the API. */
export async function startApi({ databaseUrl, port }: ApiOptions): Promise<RunningApi> {
	const connection = connect(databaseUrl);
	await migrate(connection.db);
	const app = createApp({ db: connection.db });
	return new Promise((resolve) => {
		const server = serve({ fetch: app.fetch, port }, (info: AddressInfo) => {
			resolve({
				url: new URL(`http://localhost:${info.port}`),
				close: async () => {
					await new Promise<void>((done, fail) =>
						server.close((error) => (error ? fail(error) : done()))
					);
					await connection.close();
				}
			});
		});
	});
}
