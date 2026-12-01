import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { connect, migrate, type Database } from './client.ts';

/** Same major versions as `compose.yaml`. */
const POSTGIS_IMAGE = 'postgis/postgis:18-3.6';

export interface TestDatabase {
	db: Database;
	url: string;
	stop: () => Promise<void>;
}

/** Starts a throwaway PostGIS container with the schema migrated. Needs Docker. */
export async function startTestDatabase(): Promise<TestDatabase> {
	const container = await new PostgreSqlContainer(POSTGIS_IMAGE).start();
	const url = container.getConnectionUri();
	const { db, close } = connect(url);
	await migrate(db);
	return {
		db,
		url,
		stop: async () => {
			await close();
			await container.stop();
		}
	};
}
