## Why

Every search in Punya is framed by the commander: their Pledged Power, where they are, their rank and the ship they fly. Today the site has only a wordmark. This change builds the home page from v1 ticket 11:

- the Commander panel, where the commander sets all of this and keeps it in their browser;
- the tile board of Activities;
- the header strip, shown on every page.

The Activity pages of ticket 12 are built on top of it.

### Success condition

On the home page, a commander can:

- pick their Pledged Power;
- set a Reference System by typing a name with autocomplete;
- optionally enter their Powerplay rank;
- create several Ship Profiles and mark one active.

Everything survives a page reload with no account. The settings can be exported to a JSON file and imported elsewhere, and an import replaces them all after a confirmation. A visitor without a Pledged Power is kept on the home page.

The header on every page shows:

- the Pledged Power, with its insignia and accent;
- the Reference System;
- the active Ship Profile;
- a countdown to the next Cycle tick.

The Pledged Power can be changed from the header.

The home page shows one tile per v1 Activity, listing the Operations it serves for the Pledged Power. The tiles stay unavailable until ticket 12 builds the Activity pages.

Storybook interaction tests in `pnpm test` show each of these. API tests show that the browser can call the API from the site's own origins, and from no other.

**Affected requirements:**

- V1-11-01 to V1-11-05 in `commander-setup`, which is new. V1-11-01 to V1-11-04 replace the imported restatements of the ticket, and V1-11-05 is added for the unpledged gate.
- REF-04 in `reference-system`, which is new: cross-origin reads by the site.

## What Changes

- **Commander settings:** a versioned settings record kept in `localStorage`, holding the Pledged Power, Reference System, optional rank, and Ship Profiles with one active.
- **Commander panel:**
  - a Power picker;
  - a Reference System input with autocomplete (REF-01) and exact-name resolution before saving (REF-02);
  - a rank input;
  - a Ship Profile editor.
- **Portability:** JSON export and import. An import replaces all settings after a confirmation, and an invalid file changes nothing.
- **Header strip:** the Power, with its insignia, accent and a switcher; the Reference System; the active Ship Profile; and the Cycle countdown.
- **Activity tiles:** one per v1 Activity, with its Operations for the Pledged Power, in the unavailable state until ticket 12.
- **Unpledged gate:** without a Pledged Power, every page other than home leads back to home.
- **Text input hover:** text inputs no longer fill with the accent on hover; their border glows instead, as the developer asked while reviewing the home page. Buttons and tiles keep the accent fill, as the game's cursor highlight does.
- **API access from the browser:** the API answers cross-origin GET requests from the site's configured origins only. The web app reads the API's address from a public setting.

## Capabilities

- **New:** `commander-setup`.
- **Modified:** `reference-system` (REF-04 added) and `design-system` (V1-10-03: text inputs glow on hover instead of inverting).

## Impact

- `packages/web`: new routes and components, a settings store, an API client, and stories.
- `packages/api`: CORS for the configured origins, with its tests.
- A public web setting for the API's address, and an API setting for the allowed origins.
- No new dependency: Hono, which the API already uses, includes CORS support.

## Decisions confirmed by the developer on 13 December 2026

- **Activity tiles:** shown in the design system's unavailable state, not clickable, until ticket 12 builds the Activity pages.
- **Rank:**
  - an optional whole number of 1 or more, with blank meaning unset;
  - ranks above 100 are allowed, since commanders reach them, but give no further benefit, and the domain already treats them as rank 100.
- **Import:** replaces every setting, after a confirmation.
- **Reference System:** saved only once the API resolves the exact name. Otherwise the panel says the system was not found.
- **API access:** direct from the browser, with CORS limited to the site's origins and GET, so Cloudflare can keep caching responses.

## Review depth

Standard. The change builds known behavior from a ticket in a capability that the adoption already mapped, and the developer settled every open product question above. The new trust boundary, the browser reaching the API, gets the Security section in `design.md`.

## Open questions

- **The production origins.** The v1 plan names `punya.uk` and `api.punya.uk`. The allowed origins are configuration, so they can change without a code change, but production is ticket 14's.
- **Story 7.** Showing rank-dependent estimates as a range when rank is unset belongs to the Activity pages (ticket 12). This change only stores rank as unset.

Source [ticket 11](../../../.scratch/v1/issues/11-home-page.md). Original status `ready-for-agent`. Original dependencies 10 and 02, both archived.
