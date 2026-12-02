// Process entry point for the listener: live EDDN ingestion plus the Spansh bootstrap and reconcile.
import { connect } from '@punya/db';
import { ingestEddnMessage } from './eddn/ingest.ts';
import { subscribeToEddn } from './eddn/subscribe.ts';
import { runSpanshImports } from './spansh/schedule.ts';

const databaseUrl = process.env.DATABASE_URL;
if (databaseUrl === undefined) throw new Error('DATABASE_URL is not set');

const { db } = connect(databaseUrl);
runSpanshImports(db);
void subscribeToEddn((json, receivedAt) => ingestEddnMessage(db, json, receivedAt));
