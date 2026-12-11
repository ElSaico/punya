import { describe, expect, it } from 'vitest';
import { formatAge, formatEstimate, inputLabel, isoDuration } from './format.ts';

describe('formatEstimate', () => {
	it('shows equal bounds as one approximate value', () => {
		expect(formatEstimate({ min: 120, max: 120 })).toBe('~120');
	});
	it('shows a range with its bounds', () => {
		expect(formatEstimate({ min: 80, max: 120 })).toBe('~80–120');
	});
	it('shows bounds that round alike as one value', () => {
		expect(formatEstimate({ min: 0.34, max: 0.31 })).toBe('~0.3');
	});
	it('groups thousands', () => {
		expect(formatEstimate({ min: 1200, max: 12500 })).toBe('~1,200–12,500');
	});
});

describe('formatAge', () => {
	it.each([
		[30_000, '<1M'],
		[45 * 60_000, '45M'],
		[(2 * 60 + 14) * 60_000, '2H 14M'],
		[(3 * 24 + 4) * 3_600_000 + 5 * 60_000, '3D 4H']
	])('formats %i ms as %s', (ageMs, text) => {
		expect(formatAge(ageMs)).toBe(text);
	});
});

describe('isoDuration', () => {
	it('gives hours and minutes', () => {
		expect(isoDuration((26 * 60 + 5) * 60_000)).toBe('PT26H5M');
	});
});

describe('inputLabel', () => {
	it('splits camel case into a sentence', () => {
		expect(inputLabel('destinationMarket')).toBe('Destination market');
		expect(inputLabel('system')).toBe('System');
	});
});
