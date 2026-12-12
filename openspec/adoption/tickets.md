# Ticket reconciliation

Frozen source `4c8aa68b6cfd575de34f15ec7fbd64186f24a85e`. All original descriptions, source-labelled acceptance criteria and comments remain versioned in the linked files. Rows below carry forward source criteria and their disposition. The six open changes are blocked by the project hold.

## 01 · Monorepo scaffold and CI

Source [ticket 01](../../.scratch/v1/issues/01-monorepo-scaffold.md). Original status `resolved`. Original dependencies none.

Historical implementation: [OPS-02](../specs/project-infrastructure/spec.md). [Implementation evidence](../../.github/workflows/ci.yml).

Scope limit: Web and Storybook are scaffolds. CI covers main pushes and pull requests.

### Source criteria

> Run `git init`, then set up a pnpm workspace with the packages `domain`, `db`, `listener`, `api` and `web` (SvelteKit on the Cloudflare adapter, plus Storybook). Configure shared TypeScript, ESLint and Prettier, and Vitest. Add a GitHub Actions workflow that runs lint, typecheck and tests on every push and pull request. See `.scratch/v1/spec.md`, Architecture.

> - `pnpm install && pnpm lint && pnpm typecheck && pnpm test` pass on a clean clone.

> - `pnpm --filter web dev` and `pnpm --filter web storybook` both start.

Original implementation notes, corrections, provenance and open items: [ticket comments](../../.scratch/v1/issues/01-monorepo-scaffold.md#comments).

## 02 · Domain model and Operation eligibility

Source [ticket 02](../../.scratch/v1/issues/02-domain-model-and-eligibility.md). Original status `resolved`. Original dependencies 01.

Historical implementation: [PP-01](../specs/powerplay-rules/spec.md), [ELIG-01](../specs/activity-eligibility/spec.md), [ELIG-02](../specs/activity-eligibility/spec.md). [Implementation evidence](../../packages/domain/src/eligibility.ts).

Scope limit: Power Contact filtering is deferred to the API. Capitals match by name. The conflict threshold assumes the source fraction. The historical .txt citation resolves to the committed HTML.

### Source criteria

> In `domain`: Powers (canonical names, plus normalisation of Spansh and journal variants such as "A. Lavigny-Duval"), Powerplay State, Contested System, Supporting System range (20/30 ly), and Operation resolution (system plus Pledged Power → Acquisition, Reinforcement, Undermining or none). Add per-Power tables for Capitals, Preferred Activities (keyed by Power, Activity and Operation) and Vulnerabilities, transcribed from `.scratch/v1/sources/powerplay-2.0-activities-first-post.html` (the Capitals aren't in it, so verify those separately), plus the commodity for each Power and Operation from `.scratch/v1/sources/power-commodities.md`, and rival Vulnerabilities counting as Acquisition in Contested Systems (low confidence), exclude Capitals from Reinforcement and Undermining, mark which Undermining activities a Stronghold Carrier blocks, and the eligibility rules for each v1 Activity from the spec table. Test-first with case tables. Use glossary terms throughout.

Original implementation notes, corrections, provenance and open items: [ticket comments](../../.scratch/v1/issues/02-domain-model-and-eligibility.md#comments).

## 03 · Merit formula table and calculator

Source [ticket 03](../../.scratch/v1/issues/03-merit-calculator.md). Original status `resolved`. Original dependencies 02.

Historical implementation: [MER-03](../specs/merit-estimation/spec.md), [MER-01](../specs/merit-estimation/spec.md), [MER-02](../specs/merit-estimation/spec.md), [RANK-01](../specs/opportunity-ranking/spec.md). [Implementation evidence](../../packages/domain/src/merits.ts).

Scope limit: Rank perks lack sources. Per-Cycle totals, stale progress as unknown, and wider low-confidence displays remain open. The API owns the three-origin cap and distance, pad and age filters.

### Source criteria

> A versioned formula table: one entry per Activity and Operation, each with a base Control Points value per unit, a source URL, a confidence level and a date. Starting values come from the community wiki (https://elite-dangerous.fandom.com/wiki/Merits) and the SOTL reference card (https://heatmap.sotl.org.uk/powers/refcard). Use its worked examples as test cases: a Kaine ship scan with 3 base CP earns 26 merits; an Antal undermining donation of 1M Cr with 27 base CP earns 64 merits at −50% penalties. The calculator:

> - computes a Merit Rate and a Merit Projection (quantity, Ship Profile cargo, power commodity allowance by rank);

> - follows the pipeline in spec.md, Merits: Preferred Activity bonus and round up, then Control Point penalties, then merit modifiers added together, then ×4 (×6 for exploration data);

> - outputs a value or a range together with its confidence.

> Test-first.

Original implementation notes, corrections, provenance and open items: [ticket comments](../../.scratch/v1/issues/03-merit-calculator.md#comments).

## 04 · Database schema (Postgres + PostGIS via Drizzle)

Source [ticket 04](../../.scratch/v1/issues/04-database-schema.md). Original status `resolved`. Original dependencies 01.

Historical implementation: [DB-01](../specs/project-infrastructure/spec.md), [OPS-01](../specs/project-infrastructure/spec.md), [SITE-01](../specs/site-opportunities/spec.md). [Implementation evidence](../../packages/db/src/schema.ts).

Scope limit: The schema, migrations and spatial query are foundations. Production and the real bootstrap are pending.

### Source criteria

> In `db`, add a Drizzle schema with custom PostGIS `POINTZ` columns. Tables: systems (with Powerplay fields and conflict progress), stations, market snapshots, rings and hotspots, signals (megaship, Resource Extraction Site, conflict zone) and Cycles. Every record carries `observedAt`. Add a 3D spatial index, migrations, a docker-compose service for local development (Postgres + PostGIS), and a Testcontainers helper. Include a query helper for "systems within N ly of a point" with a test.

Original implementation notes, corrections, provenance and open items: [ticket comments](../../.scratch/v1/issues/04-database-schema.md#comments).

## 05 · Spansh bootstrap and nightly reconcile

Source [ticket 05](../../.scratch/v1/issues/05-spansh-import.md). Original status `resolved`. Original dependencies 04, 02.

Historical implementation: [ING-01](../specs/data-ingestion/spec.md). [Implementation evidence](../../packages/listener/src/spansh/import.ts).

Scope limit: Reconciliation keeps old rows. Downstream consumers must account for age. EDDN supplies non-dockable signals, carrier presence and Cycle starts.

### Source criteria

> Stream-parse `galaxy_populated.json.gz` (about 4.7 GB, one system per line) without loading it into memory, and upsert only the stored data set from the spec. The same importer then runs nightly on `galaxy_1day.json.gz`. A record is written only if it's newer than the stored one. Normalise Power names. Test against a small fixture excerpt.

Original implementation notes, corrections, provenance and open items: [ticket comments](../../.scratch/v1/issues/05-spansh-import.md#comments).

## 06 · EDDN listener

Source [ticket 06](../../.scratch/v1/issues/06-eddn-listener.md). Original status `resolved`. Original dependencies 04, 02.

Historical implementation: [ING-02](../specs/data-ingestion/spec.md), [FRESH-01](../specs/freshness/spec.md). [Implementation evidence](../../packages/listener/src/eddn/ingest.ts).

Scope limit: A first FSS batch for a still-unknown system can be dropped. An incomplete split arrival list can remove real signals or falsely suggest carrier absence.

### Source criteria

> A separate process that subscribes over ZeroMQ to `tcp://eddn.edcd.io:9500` and decompresses each message with zlib.

> - Accept only Live game versions 4.x and above.

> - Handle `journal/1` (FSDJump, Location, CarrierJump, Docked, SAASignalsFound), `commodity/3` and `fsssignaldiscovered/1`.

> - Write a record only if it's newer than the stored one.

> - Detect Cycle starts (the first observations showing reset per-Cycle totals after Thursday maintenance) and record them.

> - Expose a timestamp of the last message received, for the silence alert.

> - Record Stronghold Carrier presence per system, from whichever EDDN signal identifies it. First check what the journal emits for these carriers.

> - Reconnect after disconnects.

> - Test by replaying recorded fixtures.

Original implementation notes, corrections, provenance and open items: [ticket comments](../../.scratch/v1/issues/06-eddn-listener.md#comments).

## 07 · API skeleton and Reference System resolution

Source [ticket 07](../../.scratch/v1/issues/07-api-skeleton-reference-system.md). Original status `resolved`. Original dependencies 04.

Historical implementation: [REF-01](../specs/reference-system/spec.md), [REF-02](../specs/reference-system/spec.md), [REF-03](../specs/reference-system/spec.md). [Implementation evidence](../../packages/api/src/reference-system.ts).

Scope limit: Cache-Control is emitted by the API. The Cloudflare Cache Rule and query-aware key belong to ticket 14.

### Source criteria

> A separate API process. Drizzle migrations run on start-up. Add a health endpoint that reports how long ago the last EDDN message arrived. Add system name autocomplete over stored systems, and exact-name resolution of systems we don't store via EDSM or Spansh, cached in the database. Set `Cache-Control` headers so Cloudflare caches responses for about 2 minutes.

Original implementation notes, corrections, provenance and open items: [ticket comments](../../.scratch/v1/issues/07-api-skeleton-reference-system.md#comments).

## 08 · Opportunity endpoints for Site Activities

Source [ticket 08](../../.scratch/v1/issues/08-site-opportunities-api.md). Original status `resolved`. Original dependencies 07, 02.

Historical implementation: [SITE-01](../specs/site-opportunities/spec.md), [FRESH-02](../specs/freshness/spec.md). [Implementation evidence](../../packages/api/src/site-opportunities.ts).

Scope limit: The Site API omits the observed Cycle start. Pad validation does not filter Sites. Outpost holoscreens are assumed.

### Source criteria

> `GET /activities/{bounty-hunting,holoscreen-hacking,megaship-scanning}/opportunities` with the query parameters `ref`, `maxDistance`, `maxAge`, `power` and `pad`. Return raw candidates that pass the eligibility rules (including Contested flags and conflict progress), with their distance computed in the database and the `observedAt` of each input. Cap the results at about 500, keeping the nearest. Integration-test against PostGIS.

Original implementation notes, corrections, provenance and open items: [ticket comments](../../.scratch/v1/issues/08-site-opportunities-api.md#comments).

## 09 · Opportunity endpoints for Route Activities

Source [ticket 09](../../.scratch/v1/issues/09-route-opportunities-api.md). Original status `ready-for-agent`. Original dependencies 07, 02.

Execution owner: [active task list](../changes/archive/2026-12-10-route-opportunities/tasks.md). Agent-eligible only after hold and blockers clear.

### Source criteria

> `GET /activities/{power-commodities,trade,mining}/opportunities`. The pairing rules:

> - both endpoints lie within `maxDistance` of the Reference System;

> - for Acquisition, the origin is a Supporting System of the destination;

> - for Reinforcement and Undermining Mining, origin and destination are the same system;

> - Trade only qualifies at a profit of 40% or more;

> - at most 3 origins per destination, the best by margin.

> Return both distances and the `observedAt` of each input. Integration-test against PostGIS.

## 10 · Design system and Storybook

Source [ticket 10](../../.scratch/v1/issues/10-design-system-storybook.md). Original status `ready-for-agent`. Original dependencies 01.

Execution owner: [active task list](../changes/archive/2026-12-12-design-system/tasks.md). Agent-eligible only after hold and blockers clear.

### Source criteria

> Our own CSS, inspired by DW3 (no copying DW3's files):

> - colour tokens derived from a single hue, with Power colours as accents;

> - self-hosted fonts: Sintony for body text, Euro Caps for everything else;

> - components: panels, tiles, dividers, buttons and inputs, badges, the Opportunity table (stacked cards below about 600px, usable down to 360px), the Data Age tooltip, `~` and range values, and Power insignia (EDAssets SVGs; Archer uses Hudson's, Kaine a placeholder).

> Each component gets stories with fixture data and Storybook interaction tests.

## 11 · Home page: Commander panel, tile board, header strip

Source [ticket 11](../../.scratch/v1/issues/11-home-page.md). Original status `ready-for-agent`. Original dependencies 10, 02.

Execution owner: [active task list](../changes/commander-setup/tasks.md). Agent-eligible only after hold and blockers clear.

### Source criteria

> The Commander panel stores everything in `localStorage`: Pledged Power, Reference System (autocomplete from the API), rank, and several Ship Profiles (pad size, cargo, jump range) with one active, plus JSON import and export. The tile board has one tile per v1 Activity, showing its Operations for the Pledged Power. The header strip on every page shows Power, Reference System, active Ship Profile and the Cycle countdown. Unpledged commanders can only use the home page.

## 12 · Activity page

Source [ticket 12](../../.scratch/v1/issues/12-activity-page.md). Original status `ready-for-agent`. Original dependencies 11, 03, 08, 09.

Execution owner: [active task list](../changes/activity-search-interface/tasks.md). Agent-eligible only after hold and blockers clear.

### Source criteria

> `/activities/[activity]` has:

> - filters (Operation, max distance, max Data Age defaulting to 7 days, pad size, quantity) and the Pledged Power, all in the query string, with the URL winning over saved preferences;

> - a calculator panel prefilled from the active Ship Profile;

> - a table of Opportunities with Merit Rate, Merit Projection, distance and estimated jumps, Operation, Contested flag and Data Age (the oldest input wins, with "previous Cycle" marking);

> - sorting by Projection, otherwise by Rate.

> Add Playwright end-to-end tests for a Site Activity and a Route Activity.

## 13 · About page and footer

Source [ticket 13](../../.scratch/v1/issues/13-about-page-footer.md). Original status `ready-for-agent`. Original dependencies 10, 03.

Execution owner: [active task list](../changes/reference-and-transparency/tasks.md). Agent-eligible only after hold and blockers clear.

### Source criteria

> `/about` covers the data sources (EDDN, Spansh, EDSM) and shows the merit formula table rendered from `domain`, with sources and confidence. Add a Known limitations section that names the HIP 87621 contested-zone rules as unsupported. The footer carries Frontier's fan-site disclaimer and an EDAssets credit; no ads or donation links (ADR 0002). Add a "report a correction" link that opens a prefilled GitHub issue for any formula.

## 14 · Production infrastructure and deploys

Source [ticket 14](../../.scratch/v1/issues/14-production-infrastructure.md). Original status `ready-for-human`. Original dependencies 06, 07.

Execution owner: [active task list](../changes/production-infrastructure/tasks.md). Human-owned.

### Source criteria

> Steps:

> - Provision a Hetzner CX22 running Docker Compose.

> - Restrict the firewall to Cloudflare IP ranges plus SSH.

> - Point the DNS for `punya.uk` and `api.punya.uk` at Cloudflare.

> - Add one Cloudflare rate-limiting rule on the API.

> - Set up an uptime check, plus an alert when the health endpoint shows no EDDN message for 10 minutes.

> - Add GitHub Actions deploys: `wrangler deploy` for `web`, Storybook to Cloudflare Pages, and GHCR images plus `docker compose pull && up -d` over SSH for the backend.

> - Run the first Spansh bootstrap on the server.

> - No backups (Spansh re-bootstrap is the recovery plan).

Original implementation notes, corrections, provenance and open items: [ticket comments](../../.scratch/v1/issues/14-production-infrastructure.md#comments).
