# Backend runs on a single VPS, not on Cloudflare

The frontend is a SvelteKit app on Cloudflare Workers, but the backend (EDDN listener, REST API, database) runs on one small always-on VPS, with Cloudflare caching the API in front. EDDN is a ZeroMQ PUB stream that needs a long-lived TCP subscription: Workers have no ZeroMQ library, and a Durable Object's socket stops keeping it alive after 15 minutes, so a listener there would be evicted and miss data, while also paying per-duration and per-write costs. A VPS gives one fixed monthly cost and no per-write billing.

## Considered Options

- **VPS listener relaying to Workers + D1**: removes the API server, but adds a hop, and D1 bills per row written.
- **All-Cloudflare (Durable Object socket or Containers)**: fragile reconnects, unclear costs.

## Consequences

The database is PostgreSQL + PostGIS on the same VPS (accessed through Drizzle), because the core queries are 3D distance queries ("systems within N ly of a point", "supporting system within 20/30 ly"). SQLite was rejected for its weak spatial support.
