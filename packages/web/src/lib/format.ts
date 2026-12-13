import type { MeritRange } from '@punya/domain';

const NUMBER = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });

/** A Merit estimate, always approximate: `~120` or `~80–120`. */
export function formatEstimate({ min, max }: MeritRange): string {
	const low = NUMBER.format(min);
	const high = NUMBER.format(max);
	return low === high ? `~${low}` : `~${low}–${high}`;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** An age as a readout: `<1M`, `45M`, `2H 14M`, `3D 4H`. */
export function formatAge(ageMs: number): string {
	if (ageMs < MINUTE) return '<1M';
	const days = Math.floor(ageMs / DAY);
	const hours = Math.floor((ageMs % DAY) / HOUR);
	const minutes = Math.floor((ageMs % HOUR) / MINUTE);
	if (days > 0) return `${days}D ${hours}H`;
	if (hours > 0) return `${hours}H ${minutes}M`;
	return `${minutes}M`;
}

/** An age as an ISO 8601 duration, for `<time datetime>`. */
export function isoDuration(ageMs: number): string {
	const minutes = Math.floor(ageMs / MINUTE);
	return `PT${Math.floor(minutes / 60)}H${minutes % 60}M`;
}

/** A Data Age input's key, such as `originMarket`, as `Origin market`. */
export function inputLabel(input: string): string {
	const words = input.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
	return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Time left as a readout: `6D 04:12:09`, or `04:12:09` within the last day. */
export function formatCountdown(leftMs: number): string {
	const seconds = Math.max(0, Math.floor(leftMs / 1000));
	const days = Math.floor(seconds / 86_400);
	const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
		.map((part) => String(part).padStart(2, '0'))
		.join(':');
	return days > 0 ? `${days}D ${clock}` : clock;
}
