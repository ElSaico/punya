import { describe, expect, it } from 'vitest';
import { formatAge, formatCountdown, formatEstimate, inputLabel, isoDuration } from './format.ts';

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

describe('formatCountdown', () => {
	const SECOND = 1000;
	const DAY = 86_400 * SECOND;
	it.each([
		[6 * DAY + (4 * 3600 + 12 * 60 + 9) * SECOND, '6D 04:12:09'],
		[DAY, '1D 00:00:00'],
		[DAY - SECOND, '23:59:59'],
		[1999, '00:00:01'],
		[0, '00:00:00'],
		[-5 * SECOND, '00:00:00']
	])('shows %i ms as %s', (left, readout) => {
		expect(formatCountdown(left)).toBe(readout);
	});
});
