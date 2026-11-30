import { describe, expect, it } from 'vitest';
import { PACKAGE_NAME } from '@punya/domain';

describe('@punya/web', () => {
	it('can import the domain package', () => {
		expect(PACKAGE_NAME).toBe('@punya/domain');
	});
});
