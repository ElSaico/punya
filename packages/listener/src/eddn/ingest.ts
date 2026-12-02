import { recordEddnMessage, writeObservations, type Database } from '@punya/db';
import { detectCycleStart } from './cycle-start.ts';
import { parseEddnMessage } from './parse.ts';

/**
 * Ingests one decoded EDDN message, as the relay sent it (JSON text), writing each record it holds
 * unless the stored one was observed at the same time or later. Every message, even one it
 * ignores, counts as received at `receivedAt` for the silence alert.
 */
export async function ingestEddnMessage(
	db: Database,
	json: string,
	receivedAt: Date = new Date()
): Promise<void> {
	await recordEddnMessage(db, receivedAt);
	const observations = parseEddnMessage(json);
	if (observations === undefined) return;
	// Before the write, which replaces the totals a reset is told from.
	for (const system of observations.systems ?? []) await detectCycleStart(db, system);
	await writeObservations(db, observations);
}
