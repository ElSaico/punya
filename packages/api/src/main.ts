// Process entry point for the api: migrates the database, then serves the REST API.
import { startApi } from './server.ts';

const databaseUrl = process.env.DATABASE_URL;
if (databaseUrl === undefined) throw new Error('DATABASE_URL is not set');

const api = await startApi({ databaseUrl, port: Number(process.env.PORT ?? 3000) });
console.log(`api: listening on ${api.url.toString()}`);
