// Readers for game values that Spansh and EDDN both carry, under their own keys.
import type { StationObservation } from '@punya/db';
import { normalisePower, type Power, type PowerplayState } from '@punya/domain';
import { isRecord } from './json.ts';

const POWERPLAY_STATES: ReadonlySet<unknown> = new Set<PowerplayState>([
	'Unoccupied',
	'Exploited',
	'Fortified',
	'Stronghold'
]);

export function powerplayStateOf(raw: unknown): PowerplayState | undefined {
	return POWERPLAY_STATES.has(raw) ? (raw as PowerplayState) : undefined;
}

export function powerOf(raw: unknown): Power | undefined {
	return typeof raw === 'string' ? normalisePower(raw) : undefined;
}

const PAD_SIZES = [
	['large', 'L'],
	['medium', 'M'],
	['small', 'S']
] as const;

/**
 * The largest pad size with at least one pad, from the counts by size: Spansh writes the sizes in
 * lower case, the journal capitalised.
 */
export function largestPad(raw: unknown): StationObservation['landingPad'] {
	if (!isRecord(raw)) return null;
	const counts = new Map(Object.entries(raw).map(([size, count]) => [size.toLowerCase(), count]));
	for (const [size, pad] of PAD_SIZES) {
		const count = counts.get(size);
		if (typeof count === 'number' && count > 0) return pad;
	}
	return null;
}
