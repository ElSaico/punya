// Process entry point for the listener. EDDN ingestion arrives with its own issue.
import { connect } from '@punya/db';
import { runSpanshImports } from './spansh/schedule.ts';

const databaseUrl = process.env.DATABASE_URL;
if (databaseUrl === undefined) throw new Error('DATABASE_URL is not set');

runSpanshImports(connect(databaseUrl).db);
