// Rebuilds or tops up the database from a Spansh dump:
//   pnpm --filter @punya/listener spansh:import [url-or-path]
// Defaults to every populated system. Records older than the stored ones are left alone.
import { connect } from '@punya/db';
import { SPANSH_DUMPS } from './download.ts';
import { importSpanshFrom } from './import.ts';

const databaseUrl = process.env.DATABASE_URL;
if (databaseUrl === undefined) throw new Error('DATABASE_URL is not set');

const source = process.argv[2] ?? SPANSH_DUMPS.populated;
const { db, close } = connect(databaseUrl);
try {
	console.log(`spansh: importing ${source}`);
	console.log('spansh: done', await importSpanshFrom(db, source));
} finally {
	await close();
}
