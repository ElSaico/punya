import { describe, expect, it } from 'vitest';
import { uplinks } from './megaships.ts';

describe('uplinks', () => {
	it.each([
		['Lowell-Class Science Vessel', 2],
		['LTT 12345 Lowell-class Researcher', 2],
		['Lowell Class Science Vessel XYZ-123', 2],
		['Hydra-Class Cargo Ship', 1],
		['HIP 4567 Bellmarsh-class Reformatory', 1],
		['Something unrecognisable', 1]
	])('counts %s as carrying %i', (name, count) => {
		expect(uplinks(name)).toBe(count);
	});
});
