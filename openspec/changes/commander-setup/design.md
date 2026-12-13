## Context

- **The web app** has one route, a wordmark on the home page, plus the design system: theme tokens, Panel, Tile, Button, TextInput, Badge, Insignia, Divider and Estimate. Its story interaction tests run in headless Chromium through `pnpm test`.
- **The domain** already provides:
  - the twelve Powers (`POWERS`, `normalisePower`);
  - the v1 Activities (`V1_ACTIVITIES`, `ACTIVITY_NAMES`) and `operationsFor(activity, power)`;
  - `nextCycleTick(now)`;
  - the `ShipProfile` and `CommanderContext` types;
  - a rank allowance that treats rank 100 and above alike.
- **The API** serves:
  - `GET /systems?q=` for prefix suggestions (REF-01);
  - `GET /systems/:name` for exact-name resolution, which returns 404 for an unknown name (REF-02).

  It sends no CORS headers today.

## Decisions

### Settings as one versioned record in localStorage

`src/lib/commander/settings.ts` defines the record:

```ts
interface CommanderSettings {
	version: 1;
	pledgedPower?: Power;
	referenceSystem?: { name: string; x: number; y: number; z: number };
	rank?: number;
	shipProfiles: NamedShipProfile[]; // ShipProfile plus a name and a stable id
	activeShipProfileId?: string;
}
```

- **Parsing:** a single function, `parseSettings(unknown)`, validates the record, and both reading `localStorage` and importing a file go through it.
  - A stored record that fails validation is treated as empty settings, so a corrupt entry cannot break the site.
  - An imported file that fails validation is rejected, and the current settings are untouched.
- **Rules it enforces:** the field rules of V1-11-01, a Pledged Power from `POWERS`, and an active profile id that exists.
- **The version field** lets a later change migrate the record.
- **The store:** a Svelte 5 runes store (`commander.svelte.ts`) holds the parsed record, writes it back on every change, and is shared by the panel, the header and the tiles.

**Alternative:** separate `localStorage` keys per field. Rejected: import and export would have to gather and validate them one by one, and a half-written state could be stored.

### The Reference System is resolved before it is saved

The input offers autocomplete from `GET /systems?q=`, debounced and limited to queries of two or more characters. Choosing a suggestion, or confirming a typed name, calls `GET /systems/:name`.

- **On success,** the resolved name and coordinates are saved.
- **On a 404,** the panel says the system was not found.
- **On a network error or 502,** the panel says the API could not be reached.

In every failure case the previous value stays.

The input follows the ARIA combobox pattern, so it works by keyboard and with screen readers. It is built on the design system's TextInput.

### API address and CORS

- **The web app's API address:** `PUBLIC_API_URL`, declared in `src/env.ts` with SvelteKit 3's `defineEnvVars` and imported from `$app/env/public`. It is public, read when the app starts rather than built in, and validated as an http(s) address. Its default is the API's local development address.
- **The API's allowed origins:** a comma-separated `ALLOWED_ORIGINS` setting.
- **Hono's built-in `cors` middleware** answers with an explicit list of allowed origins:
  - methods `GET` only;
  - `credentials` off;
  - `Accept` as the only allowed request header. Without a list, Hono echoes back whatever headers a preflight asks for.

  It never answers with `*`. With no origins configured, no cross-origin access is granted.

**Alternative:** proxying through SvelteKit server routes. The developer chose direct access, so that Cloudflare keeps caching the API's responses as ADR 0001 intends.

### Header strip, gate and tiles

- **The header strip:** `src/lib/components/HeaderStrip.svelte`, rendered by the root layout on every page.
  - The Power is shown with its Insignia and accent (`--accent` from `--power-<slug>`), and can be switched there.
  - The Reference System and the active Ship Profile are shown, or a "not set" prompt that links to the panel.
  - The Cycle countdown is a `time` element in the readout font. It updates once a second from `nextCycleTick(now)`, so it rolls over to the next tick by itself.
- **The gate:** the root layout redirects any route other than `/` to `/` when the store holds no Pledged Power. The home page then asks for a Power.
- **The tiles:** one design-system Tile per entry in `V1_ACTIVITIES`.
  - The title is `ACTIVITY_NAMES[activity]`.
  - The subtitle lists `operationsFor(activity, pledgedPower)`.
  - Each tile is disabled, using the design system's unavailable state, until ticket 12 adds the Activity pages.

### Text inputs glow on hover

V1-10-03 made every interactive component, inputs included, invert to the accent on hover. In the game, the accent fill marks where the cursor sits on buttons, rows and tiles, but no form field is ever filled with it. TextInput therefore keeps its fill and text colours on hover, and its accent border glows outward, the outer half of the focus glow. Unavailable text inputs stay grey on hover. Buttons and tiles are unchanged.

**Alternatives:** no hover change at all, or darker fields with no fill on hover. The developer chose the glow on 13 December 2026.

### Tests

Each component gets Storybook stories with interaction tests in `pnpm test`:

- the panel's fields and validation;
- the combobox against a mocked API;
- import and export;
- the header, with an injected clock for the countdown;
- the tiles.

The settings parser and the gate's redirect logic get unit tests in the web package's `server` project. The API's CORS gets tests in `packages/api` beside the existing app tests.

## Security

- **What is protected:**
  - The commander's settings. They are not secret, but they are the commander's own, and they stay in their browser.
  - The API's availability. Cross-origin access must not let other sites use the API from their visitors' browsers.
- **What can reach each new component:**
  - **The settings store:** any script on the site's origin can read `localStorage`. The site loads only its own scripts.
  - **The import:** reads a file the commander chooses. Its content is untrusted, so it is parsed as JSON and validated against the settings record. It is never evaluated or rendered as HTML, and files over 64 KB are rejected before parsing.
  - **The API:** as before, anyone can call it directly. The change adds cross-origin reads in browsers, for the configured origins only.
- **Each hop:**
  - **The browser to Cloudflare to the API:** HTTPS to Cloudflare in production, as in the v1 plan. There is no authentication, since the API serves public data.
  - **What the browser sends:** typed system names, as a query string or path segment. The API already escapes them for SQL (REF-01) and passes unknown names to EDSM and Spansh (REF-02). No credentials or cookies are sent: CORS credentials are off.
- **Pinned defaults, observed on 13 December 2026:** Hono 4.13.23's `cors` middleware, read in its source and seen with `curl` on the running app.
  - **Its defaults:** any origin (`*`); the methods GET, HEAD, PUT, POST, DELETE, PATCH and QUERY; and, with no allowed headers set, an echo of whatever headers a preflight asks for. It sends no credentials header unless enabled, and adds `Vary: Origin` whenever the origin is not `*`.
  - **What this change overrides:** the origin, to the configured list; the methods, to GET; and the allowed headers, to `Accept`.
  - **Seen on the running app:** an allowed origin is named, another origin gets no allow-origin header, and a preflight asking for POST and `Authorization` is offered only GET and `Accept`. With `ALLOWED_ORIGINS` empty, no allow-origin header is sent. The details are in T-02's evidence.
- **Residual risks, to be accepted by the developer:**
  - **Cloudflare's cache and `Vary: Origin`:** a cached response carries the allowed-origin header of the request that filled it. With one production site origin, every cached response names that origin. A second production origin would need the cache keyed by origin, which falls to ticket 14.
  - **No rate limit:** a site the developer does not control cannot read the API's responses in its visitors' browsers, but anyone can still call the API directly. That was already true, and the v1 plan's Cloudflare rate-limiting rule (ticket 14) limits it.
  - **Settings in `localStorage`:** any script that runs on the site's origin can read them. They hold no secret.
