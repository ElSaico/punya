import { describe, expect, it } from 'vitest';
import { cycleStart, nextCycleTick } from './index.ts';

describe('the Cycle schedule (Thursday 07:00 UTC)', () => {
	it.each([
		['mid-Cycle', '2026-12-01T12:00:00Z', '2026-11-26T07:00:00Z', '2026-12-03T07:00:00Z'],
		[
			'a minute before the tick',
			'2026-12-03T06:59:00Z',
			'2026-11-26T07:00:00Z',
			'2026-12-03T07:00:00Z'
		],
		['at the tick', '2026-12-03T07:00:00Z', '2026-12-03T07:00:00Z', '2026-12-10T07:00:00Z'],
		['later on tick day', '2026-12-03T23:00:00Z', '2026-12-03T07:00:00Z', '2026-12-10T07:00:00Z']
	])('%s', (_, now, start, tick) => {
		expect(cycleStart(new Date(now)).toISOString()).toBe(new Date(start).toISOString());
		expect(nextCycleTick(new Date(now)).toISOString()).toBe(new Date(tick).toISOString());
	});
});
