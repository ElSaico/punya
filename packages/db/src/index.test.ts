import { describe, expect, it } from 'vitest';
import { PACKAGE_NAME } from './index.ts';

describe('@punya/db', () => {
	it('is importable', () => {
		expect(PACKAGE_NAME).toBe('@punya/db');
	});
});
