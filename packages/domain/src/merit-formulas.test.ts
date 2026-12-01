import { describe, expect, it } from 'vitest';
import { MERIT_FORMULAS, meritFormula, operationsFor, POWERS, V1_ACTIVITIES } from './index.ts';

describe('the merit formula table', () => {
	it.each(V1_ACTIVITIES)('has a sourced, dated formula wherever %s counts', (activity) => {
		const operations = new Set(POWERS.flatMap((power) => operationsFor(activity, power)));
		for (const operation of operations) {
			const formula = meritFormula(activity, operation);
			expect(formula?.baseControlPoints, operation).toBeGreaterThan(0);
			expect(formula?.source, operation).toMatch(/^https:\/\//);
			expect(formula?.confidence, operation).toMatch(/^(high|low)$/);
			expect(formula?.date, operation).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		}
	});

	it('is versioned', () => {
		expect(MERIT_FORMULAS.version).toMatch(/^\d{4}-\d{2}-\d{2}$/);
	});
});
