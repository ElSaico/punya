import path from 'node:path';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { migrate as runMigrations } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import * as schema from './schema.ts';

export type Database = PostgresJsDatabase<typeof schema>;

export interface Connection {
	db: Database;
	close: () => Promise<void>;
}

export function connect(url: string): Connection {
	const client = postgres(url, { onnotice: () => {} });
	return {
		db: drizzle({ client, schema, casing: 'snake_case' }),
		close: () => client.end()
	};
}

const MIGRATIONS_FOLDER = path.join(import.meta.dirname, '..', 'drizzle');

/** Brings the database up to the latest schema; safe to run on every start. */
export async function migrate(db: Database): Promise<void> {
	await runMigrations(db, { migrationsFolder: MIGRATIONS_FOLDER });
}
