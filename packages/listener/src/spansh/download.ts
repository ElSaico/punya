import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';

/** Spansh's dumps: every populated system for the bootstrap, and the last day's changes. */
export const SPANSH_DUMPS = {
	populated: 'https://downloads.spansh.co.uk/galaxy_populated.json.gz',
	lastDay: 'https://downloads.spansh.co.uk/galaxy_1day.json.gz'
} as const;

/** Opens a gzipped Spansh dump as a byte stream, without saving it to disk. */
export async function downloadSpanshDump(url: string): Promise<Readable> {
	const response = await fetch(url);
	if (!response.ok || response.body === null) {
		throw new Error(`Spansh dump ${url} answered ${response.status} ${response.statusText}`);
	}
	return Readable.fromWeb(response.body as ReadableStream<Uint8Array>);
}
