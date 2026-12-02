/** How long a Cycle lasts, from one Thursday tick to the next. */
export const CYCLE_MS = 7 * 24 * 60 * 60 * 1000;
/** A known tick: Thursday 2026-01-01 07:00 UTC. Ticks repeat every week from it. */
const KNOWN_TICK_MS = Date.UTC(2026, 0, 1, 7);

/**
 * When the current Cycle began, by the schedule. The listener may observe that a tick ran late; pass
 * that observed start to the functions that take one instead.
 */
export function cycleStart(now: Date): Date {
	const weeks = Math.floor((now.getTime() - KNOWN_TICK_MS) / CYCLE_MS);
	return new Date(KNOWN_TICK_MS + weeks * CYCLE_MS);
}

/** When the current Cycle is scheduled to end, for the header's countdown. */
export function nextCycleTick(now: Date): Date {
	return new Date(cycleStart(now).getTime() + CYCLE_MS);
}
