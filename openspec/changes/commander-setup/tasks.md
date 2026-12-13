## 1. Commander setup

Source [ticket 11](../../../.scratch/v1/issues/11-home-page.md). Original status `ready-for-agent`. Original dependencies 10 and 02, both archived. Owner: agent, with the developer owning T-07. Claim: none.

Story checks run as Storybook interaction tests in headless Chromium through `pnpm test`, and unit tests in the web package's `server` project, on the task's candidate commit.

- [ ] 1.1 T-01 Settings record and store. Owner: agent. Blockers: none.
  - **Scope:** `CommanderSettings`, `parseSettings` and the runes store backed by `localStorage`, as `design.md` describes.
  - **Check:** unit tests show:
    - a valid record round-trips through `localStorage`;
    - every V1-11-01 field rule is enforced;
    - a corrupt stored record yields empty settings;
    - deleting the active Ship Profile makes the first remaining one active.
- [ ] 1.2 T-02 API access and the Reference System input. Owner: agent. Blockers: T-01.
  - **Scope:**
    - `ALLOWED_ORIGINS` and Hono's `cors` middleware in the API (REF-04);
    - `PUBLIC_API_URL` and an API client in the web app;
    - the Reference System combobox.
  - **Check:**
    - API tests: an allowed origin is named in the response; another origin is granted nothing; preflights refuse credentials and methods other than GET; an empty setting grants nothing.
    - The security note's pinned defaults are observed on the running API and recorded.
    - Stories with a mocked API: suggestions appear for a prefix; choosing one saves the resolved system; an unknown name and an unreachable API each show their message and keep the previous value; the combobox works by keyboard.
- [ ] 1.3 T-03 Commander panel. Owner: agent. Blockers: T-01, T-02.
  - **Scope:** the Power picker, rank input and Ship Profile editor on the home page, with the Reference System input.
  - **Check:** stories show:
    - each V1-11-01 scenario, including a reload restoring every setting;
    - per-field validation messages;
    - rank left blank saved as unset.
- [ ] 1.4 T-04 Import and export. Owner: agent. Blockers: T-01, T-03.
  - **Scope:** export to a JSON file; import with a confirmation; rejection of invalid or oversized files.
  - **Check:** stories show:
    - each V1-11-02 scenario: the round trip, a cancelled import, and an invalid file, both non-JSON and an invalid record;
    - a file over 64 KB is rejected.
- [ ] 1.5 T-05 Header strip and the unpledged gate. Owner: agent. Blockers: T-01.
  - **Scope:** the header in the root layout, with the Power switcher, insignia and accent, the countdown and the "not set" prompts; the redirect to home without a Pledged Power.
  - **Check:**
    - stories show each V1-11-04 scenario, the countdown with an injected clock across a Cycle tick included;
    - a unit test of the gate shows each V1-11-05 scenario.
- [ ] 1.6 T-06 Activity tiles. Owner: agent. Blockers: T-01.
  - **Scope:** the tile board on the home page.
  - **Check:** stories show:
    - one tile per v1 Activity, with `operationsFor` listed for the Pledged Power;
    - the tiles update when the Power changes;
    - no tile can be activated by pointer or keyboard.
- [ ] 1.7 T-07 Developer review of the home page. Owner: developer. Blockers: T-03 to T-06.
  - **Scope:** use the home page in Storybook or the dev server against a local API.
  - **Check:** the developer approves it, or lists changes, in the working conversation.

## Approvals

- 13 December 2026: the developer approved commander-setup (V1-11-01 to V1-11-05, REF-04, the design with its security note and residual risks, and tasks T-01 to T-07) in the working conversation, after reviewing revision `11e2e89`.

## Evidence

## Story coverage

Original story IDs: 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, plus the header placement of 56 from design-system. [Story wording and remaining scope](../../adoption/stories.md). Story 7's presentation of rank-dependent ranges belongs to activity-search-interface (ticket 12).
