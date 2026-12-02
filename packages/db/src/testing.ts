import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { connect, migrate, type Database } from './client.ts';

/** Same major versions as `compose.yaml`. */
const POSTGIS_IMAGE = 'postgis/postgis:18-3.6';

export interface TestDatabase {
	db: Database;
	url: string;
	stop: () => Promise<void>;
}

/**
 * Starts a throwaway PostGIS container, with the schema migrated unless `migrated` is false. Needs
 * Docker.
 */
export async function startTestDatabase({ migrated = true } = {}): Promise<TestDatabase> {
	const container = await new PostgreSqlContainer(POSTGIS_IMAGE).start();
	const url = container.getConnectionUri();
	const { db, close } = connect(url);
	if (migrated) await migrate(db);
	return {
		db,
		url,
		stop: async () => {
			await close();
			await container.stop();
		}
	};
}
