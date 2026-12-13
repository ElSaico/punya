## 1. Commander setup

Source [ticket 11](../../../.scratch/v1/issues/11-home-page.md). Original status `ready-for-agent`. Original dependencies 10 and 02, both archived. Owner: agent, with the developer owning T-07. Claim: none.

Story checks run as Storybook interaction tests in headless Chromium through `pnpm test`, and unit tests in the web package's `server` project, on the task's candidate commit.

- [x] 1.1 T-01 Settings record and store. Owner: agent. Blockers: none.
  - **Scope:** `CommanderSettings`, `parseSettings` and the runes store backed by `localStorage`, as `design.md` describes.
  - **Check:** unit tests show:
    - a valid record round-trips through `localStorage`;
    - every V1-11-01 field rule is enforced;
    - a corrupt stored record yields empty settings;
    - deleting the active Ship Profile makes the first remaining one active.
- [x] 1.2 T-02 API access and the Reference System input. Owner: agent. Blockers: T-01.
  - **Scope:**
    - `ALLOWED_ORIGINS` and Hono's `cors` middleware in the API (REF-04);
    - `PUBLIC_API_URL` and an API client in the web app;
    - the Reference System combobox.
  - **Check:**
    - API tests: an allowed origin is named in the response; another origin is granted nothing; preflights refuse credentials and methods other than GET; an empty setting grants nothing.
    - The security note's pinned defaults are observed on the running API and recorded.
    - Stories with a mocked API: suggestions appear for a prefix; choosing one saves the resolved system; an unknown name and an unreachable API each show their message and keep the previous value; the combobox works by keyboard.
- [x] 1.3 T-03 Commander panel. Owner: agent. Blockers: T-01, T-02.
  - **Scope:** the Power picker, rank input and Ship Profile editor on the home page, with the Reference System input.
  - **Check:** stories show:
    - each V1-11-01 scenario, including a reload restoring every setting;
    - per-field validation messages;
    - rank left blank saved as unset.
- [x] 1.4 T-04 Import and export. Owner: agent. Blockers: T-01, T-03.
  - **Scope:** export to a JSON file; import with a confirmation; rejection of invalid or oversized files.
  - **Check:** stories show:
    - each V1-11-02 scenario: the round trip, a cancelled import, and an invalid file, both non-JSON and an invalid record;
    - a file over 64 KB is rejected.
- [x] 1.5 T-05 Header strip and the unpledged gate. Owner: agent. Blockers: T-01.
  - **Scope:** the header in the root layout, with the Power switcher, insignia and accent, the countdown and the "not set" prompts; the redirect to home without a Pledged Power.
  - **Check:**
    - stories show each V1-11-04 scenario, the countdown with an injected clock across a Cycle tick included;
    - a unit test of the gate shows each V1-11-05 scenario.
- [x] 1.6 T-06 Activity tiles. Owner: agent. Blockers: T-01.
  - **Scope:** the tile board on the home page.
  - **Check:** stories show:
    - one tile per v1 Activity, with `operationsFor` listed for the Pledged Power;
    - the tiles update when the Power changes;
    - no tile can be activated by pointer or keyboard.
- [x] 1.8 T-08 Text input hover. Owner: agent. Blockers: none.
  - **Scope:** the modified V1-10-03: TextInput keeps its fill on hover and its border glows outward; an unavailable one stays grey.
  - **Check:** stories show, with the real pointer, each new V1-10-03 scenario, and that a button still inverts on hover.
- [ ] 1.7 T-07 Developer review of the home page. Owner: developer. Blockers: T-03 to T-06, T-08.
  - **Scope:** use the home page in Storybook or the dev server against a local API.
  - **Check:** the developer approves it, or lists changes, in the working conversation.

## Approvals

- 13 December 2026: the developer approved commander-setup (V1-11-01 to V1-11-05, REF-04, the design with its security note and residual risks, and tasks T-01 to T-07) in the working conversation, after reviewing revision `11e2e89`.
- 13 December 2026: the developer approved, in the working conversation, the three departures from the design reported in T-02's evidence: `PUBLIC_API_URL` declared in `src/env.ts` and read when the app starts; the API allowing only the `Accept` request header; and the security note's pinned defaults as observed. The design was brought in line at revision `eac50b8`, which later approvals and the archive's `--reviewed` build on.

## Evidence

- T-01, 13 December 2026: every gate in `openspec/casd.toml` ran on `2e374bd` (developer's machine: Linux 7.3.8 CachyOS, Node 26.13.0, Docker, the bad memory page reserved). Result: passed. Test counts: domain 175, db 2, api 67, listener 49, web 86.
  - **What the 51 new unit tests in `src/lib/commander/` show:**
    - a full record round-trips through storage, under its own key;
    - each V1-11-01 field rule is enforced, across 18 rejected records and the per-field error messages;
    - unknown fields are dropped;
    - storage that is empty, not JSON, invalid or unreadable yields empty settings;
    - invalid settings are refused, and the store keeps what it had;
    - deleting the active Ship Profile makes the first remaining one active, and deleting the last leaves none active.
  - **Mutation checks:** making `withoutShipProfile` leave no profile active, and making the store skip validation, each failed its test. Both changes were reverted.
- T-02, 13 December 2026: every gate ran on `90590e5` (same environment as T-01). Result: passed. Test counts: domain 175, db 2, api 80, listener 49, web 99.
  - **The API (REF-04):** 13 tests in `packages/api/src/cors.test.ts` show:
    - an allowed origin is named in the response, with `Vary: Origin`;
    - another origin, and an empty configuration, are granted nothing;
    - no credentials are allowed;
    - a preflight offers only GET, and only the `Accept` header, whatever it asks for;
    - `ALLOWED_ORIGINS` refuses anything that is not exactly an origin.
  - **Mutation checks:** restoring Hono's default origin (`*`) failed 3 tests, and dropping `allowHeaders` failed the header test. Both were reverted.
  - **Pinned defaults, observed on 13 December 2026:** Hono 4.13.23's `cors`, as read in its source and seen with `curl` against the app served by `@hono/node-server`.
    - **Its defaults:**
      - origin `*`;
      - methods GET, HEAD, PUT, POST, DELETE, PATCH and QUERY;
      - with no allowed headers set, it echoes whatever `Access-Control-Request-Headers` asks for;
      - no credentials header unless enabled;
      - `Vary: Origin` whenever the origin is not `*`.
    - **What this change overrides:** origin to the configured list, methods to GET, and allowed headers to `Accept`, which stops the echo.
    - **Seen on the running app, with `ALLOWED_ORIGINS=https://punya.uk`:**
      - a GET from that origin got `access-control-allow-origin: https://punya.uk` and `vary: Origin`;
      - a GET from another origin got only `vary: Origin`;
      - a preflight asking for POST and `Authorization` got `access-control-allow-methods: GET` and `access-control-allow-headers: Accept`.
    - With `ALLOWED_ORIGINS` empty, no allow-origin header was sent.
  - **The web app:** 18 unit tests in `src/lib/api/client.test.ts` and the settings tests show:
    - the client sends the prefix and an escaped name;
    - it keeps only valid systems;
    - it turns a 404 into "not found", and a 502, a network failure or an invalid body into "unreachable".
  - **The combobox:** 6 stories show:
    - suggestions appear for a prefix and can be chosen with the arrow keys and Enter, which marks `aria-selected` and `aria-activedescendant`;
    - a click on a suggestion chooses it;
    - Escape closes the list;
    - a one-letter prefix asks for nothing;
    - an unknown name, and an unreachable API, each show their message and leave the value unsaved.
  - **Mutation checks:** dropping the hand-off of the resolved system, and making Enter ignore the highlighted option, failed two stories. Both were reverted.
  - **Departures from `design.md`, for the developer's review at acceptance:**
    - SvelteKit 3.4.1 has no `$env/static/public`. `PUBLIC_API_URL` is declared in `src/env.ts` with `defineEnvVars`, read when the app starts, and validated as an http(s) address. It is imported from `$app/env/public`.
    - The API allows the `Accept` header, which the design called "no extra allowed headers". Listing it is what stops Hono echoing other headers.
    - The security note's "Pinned defaults" line is still a placeholder. The observations above fill it.

## Story coverage

Original story IDs: 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, plus the header placement of 56 from design-system. [Story wording and remaining scope](../../adoption/stories.md). Story 7's presentation of rank-dependent ranges belongs to activity-search-interface (ticket 12).

- T-03, 13 December 2026: every gate in `openspec/casd.toml` ran on `c495316` (developer's machine, as for T-01). Result: passed. Test counts: domain 175, db 2, api 80, listener 49, web 110.
  - **What the six new stories in `CommanderPanel.stories.svelte` show,** with real pointer and keyboard input:
    - settings survive a reload: a Power, a Reference System, a rank and two Ship Profiles with the second active come back from storage in a fresh store and panel, including a decimal jump range of 28.5;
    - autocomplete suggests stored systems, and choosing one saves it;
    - an unknown system shows its message, and the saved one stays;
    - rank cleared is saved as unset, and absent from the stored record;
    - a negative cargo capacity, a jump range of 0 or below, a fractional rank and a blank name each show their message next to the field, are marked invalid and are not saved;
    - deleting the active Ship Profile makes the first remaining one active.
  - **Unit tests:** four for the field draft, and one showing that the store reads storage connected after it was created.
  - **A bug found and fixed while writing them:** each valid keystroke saves, and the field then re-read the saved value, so typing 28.5 saved 28 at "28." and became 285. The field now keeps typed text while the saved value is the one it produced. Making the draft always show the saved value failed two draft tests and the invalid-values story; the change was then reverted.
  - **Consequence of the design's choice to save valid fields at once:** typing 2.5 as a rank saves 2 on the way. 2 is then the last valid value, so the field reports 2.5 as invalid and keeps 2.
  - **On the dev server,** served locally from `c495316`'s tree:
    - the home page renders on the server with the panel and empty settings, and logs no errors;
    - in headless Chromium, settings put in `localStorage` appear after a reload, and editing the rank writes it back, with no console errors.

    This check used a script kept outside the repository.

  - **Accessibility fix:** the Insignia inside each Power button is hidden from assistive technology, so the button is announced by the Power's name alone.
- T-04, 13 December 2026: every gate in `openspec/casd.toml` ran on `613392b` (developer's machine, as for T-01). Result: passed. Test counts: domain 175, db 2, api 80, listener 49, web 120.
  - **What the four new stories in `SettingsTransfer.stories.svelte` show,** with real pointer, keyboard and file input:
    - settings move between browsers: an export, imported into a store holding other settings and confirmed, leaves exactly the exported settings, in the store and in storage; the dialog opens with focus on "Replace settings";
    - an import cancelled with the Cancel button, or with Escape, changes nothing;
    - a file that is not JSON, and one that breaks a settings rule, each say the file could not be read, open no dialog and change nothing;
    - a file over 64 KB is refused, and says so.
  - **Six unit tests** for `transfer.ts` show that an exported file reads back exactly, that three kinds of invalid content are refused, and that a file of exactly 64 KB is read while a larger one is refused.
  - **Mutation checks,** each reverted afterwards:
    - importing without waiting for the confirmation failed the cancelled-import story;
    - dropping the size check failed the 64 KB story and its unit test, because the oversized file is otherwise valid settings.
  - **On the dev server,** with a headless Chromium script kept outside the repository:
    - the browser downloaded `punya-commander.json`, holding the chosen Power;
    - after clearing storage and reloading, importing that file and confirming restored it, with no console errors.

    Controls pressed before the page has hydrated do nothing; the script waits for hydration first.
- T-05, 13 December 2026: every gate in `openspec/casd.toml` ran on `2d2fdee` (developer's machine, as for T-01). Result: passed. Test counts: domain 175, db 2, api 80, listener 49, web 138.
  - **What the four new stories in `HeaderStrip.stories.svelte` show:**
    - the commander's context: the Power is selected in the header's switcher, with its insignia; the header's border takes the Power's colour token; the Reference System and the active ship's name appear; with an injected clock, the countdown reads `6D 04:12:09` and its `datetime` is the tick;
    - the countdown passes the tick: from two seconds before, moving the clock one second past the tick turns it to `6D 23:59:59`, counting down to the following tick;
    - switching Power from the header saves the new Power, and the insignia and accent follow it;
    - incomplete settings: no Power selected and no insignia; the Reference System and ship each say "Not set", with links to `/#commander`.
  - **A new panel story** shows the home page asking an unpledged visitor to pick a Power, and the prompt going once one is picked.
  - **Unit tests:**
    - seven for the gate: an unpledged visitor on three other paths goes home and stays on home; a pledged commander opens home and two other paths;
    - six for the countdown readout.
  - **On the dev server,** with a headless Chromium script kept outside the repository, at `/about`, the not-found page, which the root layout also wraps:
    - an unpledged visitor was taken to `/`;
    - a commander with a stored Power stayed on `/about`, which shows the gate waits for stored settings;
    - both showed the header, with no page errors.
  - **Lint:** the project's `svelte/no-navigation-without-resolve` rule required the header's links and the gate's `goto` to go through `resolve()` from `$app/paths`.
- T-06, 13 December 2026: every gate in `openspec/casd.toml` ran on `ce8c61f` (developer's machine, as for T-01). Result: passed. Test counts: domain 175, db 2, api 80, listener 49, web 141.
  - **What the three new stories in `ActivityBoard.stories.svelte` show:**
    - tiles for the Pledged Power: one tile per v1 Activity, each titled with `ACTIVITY_NAMES` and listing `operationsFor` that Activity and Power. Every tile is disabled, Tab does not reach them, and the pointer shows `not-allowed`;
    - tiles follow the Pledged Power: switching from Archon Delaine, the one Power for whom Bounty Hunting undermines no one, to Denton Patreus changes the listed Operations to the new Power's;
    - no board appears before a Power is picked.
  - **Mutation check,** reverted afterwards: leaving the tiles enabled failed the first story.
  - **On the dev server:** a full-page screenshot at 1280 × 900, with stored settings, shows the header, the tile board and the panel together. It was taken only to check the layout, and is not kept.
- T-07 review, round 1, 13 December 2026: the developer reviewed the home page in Storybook and listed four changes in the working conversation:
  1. the default Euro Caps size is too small, compared with most of the game's text;
  2. the Commander panel's header does not look like anything in the game;
  3. the numeric fields look too large on desktop;
  4. the "Tiles follow the Pledged Power" story is broken.
- **Changes made,** in `229e788`:
  - **Type:** `--text-label` goes from 0.875rem to 1.125rem, near the game's Euro Caps labels at 1080p in the reference screenshots. `--text-heading` goes from 1.125rem to 1.375rem, to stay above labels. Field error messages, which are in Sintony, now use `--text-small`.
  - **Panel titles:** the raised header strip is replaced by accent capitals at heading size over an accent rule, inside the frame and with no fill, like the game's "Service Tariff" title (`…183913`).
  - **Identity page:** its type scale and sample panel are updated to match, and `docs/design/visual-identity.md` records both revisions. Under V1-10-09 these are departures from the approved Identity page, for the developer's approval.
  - **Numeric fields:** TextInput takes an optional `width`. Rank, cargo capacity and jump range are 7rem wide, and their rows wrap instead of stretching.
  - **The broken story:** confirmed in the Storybook UI. Its first run passed, but a second visit started from the store the first run had switched to Denton Patreus, and failed. Storybook keeps story modules loaded between visits, and five story files kept stores, storage, clocks or fake APIs at module level. Each file now resets them in a `beforeEach`, through a shared `storeWith` helper.
  - **Escape in the cancelled-import story:** in the Storybook UI, a synthetic Escape does not close a modal `<dialog>`, so the story failed there on every run. That step now runs only with real key presses, as the hover checks already do, and still runs in `pnpm test`.
- **Evidence for round 1:**
  - **Storybook UI:** each of the 24 stories under "Commander" was loaded in the UI and run three times without a reload, through the Interactions panel's Rerun button, with a headless Chromium script kept outside the repository. All 24 passed all three runs. As a control, with the board stories' reset disabled, "Tiles follow the Pledged Power" went PASS, FAIL, FAIL; with the reset restored, PASS three times.
  - **Home page:** a full-page dev-server screenshot at 1280 × 900 showed the new panel title, larger labels and narrower numeric fields. It is not kept.
  - **Gates, first run on `229e788`. Result: failed.**
    - Every gate passed except `pnpm test`, in the web package: all 11 story files failed to import Storybook's setup module (`setup-file-with-project-annotations.js`) with "Failed to fetch dynamically imported module", so no story ran.
    - The run followed the shutdown of a Storybook dev server started for the checks above.
    - Cause unconfirmed. A second attempt, starting Storybook, loading a story, stopping it and then running the web tests, passed all 141 tests and did not reproduce it.
  - **Gates, second run on `229e788`** (developer's machine, as for T-01). Result: passed. Test counts: domain 175, db 2, api 80, listener 49, web 141.
- T-07 review, round 2, 13 December 2026: the developer reported that, depending on the panel's width, Arissa Lavigny-Duval's surname split at the hyphen and made the first row of Power buttons taller.
  - **Cause:** at the 1.125rem label size her button needs 268 px on one line, but the Power columns could shrink to 14rem (224 px).
  - **Change,** in `b35789d`: the columns now start at 17.5rem, or the full width when the panel is narrower.
  - **New story,** "Power names stay on one line": it widens the panel from 320 px to 1400 px in 20 px steps, and checks at each width that her name is as tall as a one-line name.
    - With the old 14rem columns the story failed at 500 px (44 px against 30); the change was then restored.
    - Below 320 px a single column cannot fit her name, and it may wrap.
  - **Gates on `b35789d`** (developer's machine, as for T-01). Result: passed. Test counts: domain 175, db 2, api 80, listener 49, web 142.
- T-07 review, round 3, 13 December 2026: the developer said:
  - the "Service Tariff" text that round 1 cited is not a panel title, only a heading for the tariffs below it;
  - `h2` is unstyled;
  - no in-game form has a solid orange background.

  Asked to clarify, in the working conversation they chose:
  - a shared `h2` style for section headings;
  - text inputs that only glow at the border on hover;
  - panel titles in the style of the game's Filters dialog.

  The input hover changes V1-10-03, so a design-system delta, a design decision and T-08 were added in `00ce6d6`, for the developer's approval.

- **Changes made,** in `e0f657a`:
  - **Headings:** the theme now styles every `h2` as a section heading in white capitals at heading size, like the game's "Commodities list" and "Power standings". Before this, the theme set only their font, so they looked like field labels. "Activities" and "Ship Profiles" use it; the import dialog's title is the same at title size over a dim rule.
  - **Panel titles:** white capitals at title size over a dim rule, like the game's "Filters" dialog title (`…190834`), in place of round 1's accent title over an accent rule. The Identity page's sample panel and `docs/design/visual-identity.md` are updated to match.
  - **Text inputs (T-08):** on hover, a text input keeps its fill and text colours and its border glows outward. An unavailable one stays grey.
- T-08, 13 December 2026: every gate in `openspec/casd.toml` ran on `e0f657a` (developer's machine, as for T-01). Result: passed. Test counts: domain 175, db 2, api 80, listener 49, web 144.
  - **Two new stories in `Primitives.stories.svelte`,** using the real pointer:
    - "Text input on hover": the hovered field keeps its colours and has an outer glow with no inner one, while a hovered button still changes colour;
    - "Unavailable text input on hover": the field keeps its grey and has no glow.
  - **Control:** with `TextInput.svelte` as it was before `e0f657a`, both stories failed. The new version was then restored.
  - **Dev server:** a screenshot with the rank field hovered showed the glow, the white panel title and the white section headings. It is not kept.
- T-07 review, round 4, 13 December 2026: the developer clarified that round 3's point about orange backgrounds meant the panel itself, not the form fields. The input hover change (T-08, `00ce6d6` and `e0f657a`) therefore came from my misreading. The developer still chose it explicitly; whether it stays is for the developer to confirm.
- **Change,** in `73ac731`:
  - `Panel.svelte` has no fill, so panels sit on the page background like the game's, and only rows, tiles, buttons and fields are filled. The Identity page's sample panel and `docs/design/visual-identity.md` match.
  - **New story,** "A panel has no fill", in `Primitives.stories.svelte`.
  - The "Hue drives every colour" story failed at first, because the panel's transparent background does not change with the hue. It now skips transparent properties, which carry no theme colour; the panel's border and text are still checked.
  - The contrast checks already pair every text token with the page background, so nothing new goes unchecked.
- **Gates on `73ac731`** (developer's machine, as for T-01). Result: passed. Test counts: domain 175, db 2, api 80, listener 49, web 145.
