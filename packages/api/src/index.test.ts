import { describe, expect, it } from 'vitest';
import { PACKAGE_NAME } from './index.ts';

describe('@punya/api', () => {
	it('is importable', () => {
		expect(PACKAGE_NAME).toBe('@punya/api');
	});
});
