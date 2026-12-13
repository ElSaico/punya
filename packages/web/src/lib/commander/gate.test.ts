import { describe, expect, it } from 'vitest';
import { mustGoHome } from './gate.ts';
import { EMPTY_SETTINGS } from './settings.ts';

const PLEDGED = { ...EMPTY_SETTINGS, pledgedPower: 'Pranav Antal' } as const;

describe('mustGoHome', () => {
	it.each(['/activities/bounty-hunting', '/about', '/systems/Sol'])(
		'takes an unpledged visitor from %s to the home page',
		(path) => {
			expect(mustGoHome(path, EMPTY_SETTINGS)).toBe(true);
		}
	);

	it('leaves an unpledged visitor on the home page', () => {
		expect(mustGoHome('/', EMPTY_SETTINGS)).toBe(false);
	});

	it.each(['/', '/activities/bounty-hunting', '/about'])(
		'lets a pledged commander open %s',
		(path) => {
			expect(mustGoHome(path, PLEDGED)).toBe(false);
		}
	);
});
