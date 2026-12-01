import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import type { Readable } from 'node:stream';
import { createGunzip } from 'node:zlib';
import { writeObservations, type Database, type Observations } from '@punya/db';
import { downloadSpanshDump } from './download.ts';
import { parseSpanshLine } from './parse.ts';

/** Systems per transaction: a populated system's line can hold thousands of market lines. */
const BATCH_SIZE = 100;

export interface ImportSummary {
	/** Systems found in the dump and written where newer than the stored copy. */
	systems: number;
	/** Lines that weren't a system we store, such as unpopulated systems. */
	skipped: number;
}

/** Imports a gzipped dump from a URL or a local file. */
export async function importSpanshFrom(db: Database, source: string): Promise<ImportSummary> {
	const gzipped = /^https?:\/\//.test(source)
		? await downloadSpanshDump(source)
		: createReadStream(source);
	return importSpanshDump(db, gzipped);
}

/**
 * Streams a gzipped Spansh galaxy dump (`galaxy_populated.json.gz` or `galaxy_1day.json.gz`) into
 * the database, one system per line, never holding more than one batch in memory. Records older
 * than the stored ones are left alone, so the same import serves the bootstrap and the nightly
 * reconcile.
 */
export async function importSpanshDump(db: Database, gzipped: Readable): Promise<ImportSummary> {
	const summary: ImportSummary = { systems: 0, skipped: 0 };
	let batch: Observations[] = [];

	const lines = createInterface({ input: gzipped.pipe(createGunzip()), crlfDelay: Infinity });
	for await (const line of lines) {
		if (!line.trimStart().startsWith('{')) continue; // the enclosing `[` and `]`
		const observations = parseSpanshLine(line);
		if (observations === undefined) {
			summary.skipped++;
			continue;
		}
		summary.systems++;
		batch.push(observations);
		if (batch.length >= BATCH_SIZE) {
			await writeObservations(db, combine(batch));
			batch = [];
		}
	}
	if (batch.length > 0) await writeObservations(db, combine(batch));
	return summary;
}

/** One batch's observations as a single write. */
function combine(batch: readonly Observations[]): Observations {
	return {
		systems: batch.flatMap((o) => o.systems ?? []),
		stations: batch.flatMap((o) => o.stations ?? []),
		markets: batch.flatMap((o) => o.markets ?? []),
		rings: batch.flatMap((o) => o.rings ?? []),
		hotspots: batch.flatMap((o) => o.hotspots ?? [])
	};
}
