/**
 * Cross-origin reads for the site's own pages (REF-04). Hono's `cors` defaults are open (any
 * origin, every method, and any header a preflight asks for), so each one is set here.
 */
import type { MiddlewareHandler } from 'hono';
import { cors } from 'hono/cors';

/**
 * Lets pages on `allowedOrigins` read GET responses, without credentials. Listing `Accept`, the
 * one header the site sends, stops Hono echoing back whatever headers a preflight asks for.
 */
export function siteCors(allowedOrigins: readonly string[]): MiddlewareHandler {
	return cors({ origin: [...allowedOrigins], allowMethods: ['GET'], allowHeaders: ['Accept'] });
}

/**
 * `ALLOWED_ORIGINS` as a list of origins, such as `https://punya.uk,http://localhost:5173`. Throws
 * on anything that is not exactly an origin, so a typo cannot silently lock the site out or let
 * everyone in.
 */
export function parseAllowedOrigins(raw: string | undefined): string[] {
	const origins = (raw ?? '')
		.split(',')
		.map((origin) => origin.trim())
		.filter((origin) => origin !== '');
	for (const origin of origins) {
		if (!isOrigin(origin)) throw new Error(`ALLOWED_ORIGINS: ${origin} is not an origin`);
	}
	return origins;
}

function isOrigin(raw: string): boolean {
	try {
		return new URL(raw).origin === raw;
	} catch {
		return false;
	}
}
