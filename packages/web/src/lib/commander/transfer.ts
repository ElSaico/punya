/**
 * Moving settings between browsers as a JSON file (V1-11-02). An imported file is untrusted: it is
 * size-checked before it is read, parsed as JSON and validated like stored settings.
 */
import { parseSettings, type CommanderSettings } from './settings.ts';

/** Larger than any real settings file, small enough that reading one costs nothing. */
export const MAX_IMPORT_BYTES = 64 * 1024;

export const EXPORT_FILE_NAME = 'punya-commander.json';

export type ImportResult =
	{ ok: true; settings: CommanderSettings } | { ok: false; reason: 'too-large' | 'invalid' };

export function exportSettings(settings: CommanderSettings): Blob {
	return new Blob([JSON.stringify(settings, null, '\t')], { type: 'application/json' });
}

export async function readSettingsFile(file: Blob): Promise<ImportResult> {
	if (file.size > MAX_IMPORT_BYTES) return { ok: false, reason: 'too-large' };
	let raw: unknown;
	try {
		raw = JSON.parse(await file.text());
	} catch {
		return { ok: false, reason: 'invalid' };
	}
	const settings = parseSettings(raw);
	return settings === undefined ? { ok: false, reason: 'invalid' } : { ok: true, settings };
}
