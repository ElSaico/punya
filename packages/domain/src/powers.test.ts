import { describe, expect, it } from 'vitest';
import { normalisePower, POWERS } from './index.ts';

describe('Powers', () => {
	it('lists the twelve Powers by canonical name', () => {
		expect(POWERS).toHaveLength(12);
		expect(POWERS).toContain('Arissa Lavigny-Duval');
		expect(POWERS).toContain('Nakato Kaine');
	});

	it.each([
		['Arissa Lavigny-Duval', 'Arissa Lavigny-Duval'],
		['A. Lavigny-Duval', 'Arissa Lavigny-Duval'],
		['a. lavigny-duval', 'Arissa Lavigny-Duval'],
		['  Archon Delaine ', 'Archon Delaine'],
		['Li Yong-Rui', 'Li Yong-Rui'],
		['Jerome Archer', 'Jerome Archer'],
		['Pranav Antal', 'Pranav Antal']
	] as const)('normalises %j to %j', (raw, canonical) => {
		expect(normalisePower(raw)).toBe(canonical);
	});

	it.each(['', 'Zachary Hudson', 'The Dark Wheel'])('rejects %j as not a Power', (raw) => {
		expect(normalisePower(raw)).toBeUndefined();
	});
});
