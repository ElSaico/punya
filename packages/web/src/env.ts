/** Environment variables the app reads, checked when it starts. */
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_API_URL: {
		public: true,
		description:
			"Where the browser finds Punya's API. The API must list this site's origin in ALLOWED_ORIGINS.",
		schema: (value) => {
			if (value === undefined || value.trim() === '') return 'http://localhost:3000';
			const url = new URL(value);
			if (url.protocol !== 'https:' && url.protocol !== 'http:') {
				throw new Error(`PUBLIC_API_URL must be an http(s) address, not ${value}`);
			}
			return url.toString();
		}
	}
});
