# Database schema (Postgres + PostGIS via Drizzle)

Status: resolved
Blocked by: 01

In `db`, add a Drizzle schema with custom PostGIS `POINTZ` columns. Tables: systems (with Powerplay fields and conflict progress), stations, market snapshots, rings and hotspots, signals (megaship, Resource Extraction Site, conflict zone) and Cycles. Every record carries `observedAt`. Add a 3D spatial index, migrations, a docker-compose service for local development (Postgres + PostGIS), and a Testcontainers helper. Include a query helper for "systems within N ly of a point" with a test.

## Comments

**2026-12-01, implemented.**
- **Stack:** drizzle-orm 0.45.4, drizzle-kit 0.31.11, postgres.js 3.4.9 (v4 was days old and is a new major), image `postgis/postgis:18-3.6`.
- **POINTZ:** systems store `x`, `y` and `z` as doubles, which hold the game's 1/32 ly grid exactly. `position` is a generated `geometry(PointZ, 0)` column built from them, used only in SQL (Cartesian, so distances are in ly), so nothing parses EWKB.
- **Tables:**
  - `systems`: `id64` bigint key, Powerplay State enum, controlling Power, Powers present, `stateProgress`, per-Cycle `reinforcement`/`undermining`, `conflictProgress` jsonb, `strongholdCarrier`.
  - `stations`: keyed by MarketID.
  - `market_snapshots` plus `market_commodities`. Commodity lines take their `observedAt` from the snapshot, because they're only ever replaced together with it.
  - `rings` and `hotspots`.
  - `signals`: kind enum; megaships are non-dockable only; unique on system, kind and name.
  - `cycles`.
- **3D index:** GIST with `gist_geometry_ops_nd`. EXPLAIN confirms `ST_3DDWithin` uses it.
- **Migrations:** `0000` is a custom migration that enables PostGIS, then the generated schema. `migrate(db)` is exported for the API's start-up.
- **Local dev:** root `compose.yaml` (`db` service) and `.env.example`. Scripts `pnpm --filter @punya/db db:generate` and `db:migrate`.
- **Testcontainers:** `startTestDatabase()` is exported from `@punya/db/testing` and returns a migrated database.
- **Query:** `systemsWithin(db, point, maxDistanceLy)` returns systems nearest first, each with `distanceLy`. Tested against PostGIS.
- **Testcontainers build scripts:** the optional native builds (ssh2, cpu-features, protobufjs) are denied in `pnpm-workspace.yaml`.
