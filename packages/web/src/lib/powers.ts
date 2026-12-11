import type { Power } from '@punya/domain';

/** A Power's slug, as used in `--power-<slug>` tokens and insignia file names. */
export function powerSlug(power: Power): string {
	return power.toLowerCase().replaceAll(' ', '-');
}
