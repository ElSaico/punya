import { describe, expect, it } from 'vitest';
import { normalisePower } from '@punya/domain';

describe('@punya/web', () => {
	it('uses the domain package', () => {
		expect(normalisePower('A. Lavigny-Duval')).toBe('Arissa Lavigny-Duval');
	});
});
