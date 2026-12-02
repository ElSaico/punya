import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		include: ['src/**/*.test.ts'],
		expect: { requireAssertions: true },
		// Starting a PostGIS container can take a while on a cold image cache.
		hookTimeout: 120_000
	}
});
