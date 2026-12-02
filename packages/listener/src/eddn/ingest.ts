import {
	recordCycleStartOnReset,
	recordEddnMessage,
	writeObservations,
	type Database
} from '@punya/db';
import { CYCLE_MS, cycleStart } from '@punya/domain';
import { parseEddnMessage } from './parse.ts';

/**
 * How often, at most, the time of the last message received is written: messages arrive several a
 * second, and the silence alert counts in minutes.
 */
const LAST_MESSAGE_WRITE_INTERVAL_MS = 5000;

/**
 * Handles each message as `subscribeToEddn` passes it: records that a message was received, even
 * one it ignores, for the silence alert, then ingests it.
 */
export function eddnMessageHandler(
	db: Database
): (json: string, receivedAt: Date) => Promise<void> {
	let lastWrittenAt: number | undefined;
	return async (json, receivedAt) => {
		const at = receivedAt.getTime();
		if (lastWrittenAt === undefined || at - lastWrittenAt >= LAST_MESSAGE_WRITE_INTERVAL_MS) {
			lastWrittenAt = at;
			await recordEddnMessage(db, receivedAt);
		}
		await ingestEddnMessage(db, json);
	};
}

/**
 * Ingests one decoded EDDN message, as the relay sent it (JSON text), writing each record it holds
 * unless the stored one was observed at the same time or later.
 */
export async function ingestEddnMessage(db: Database, json: string): Promise<void> {
	const observations = parseEddnMessage(json);
	if (observations === undefined) return;
	// Before the write, which replaces the totals a reset is told from.
	for (const system of observations.systems ?? []) {
		const current = cycleStart(system.observedAt);
		const previous = new Date(current.getTime() - CYCLE_MS);
		await recordCycleStartOnReset(db, system, { current, previous });
	}
	await writeObservations(db, observations);
}
