## 1. Design system

Source [ticket 10](../../../.scratch/v1/issues/10-design-system-storybook.md). Original status `ready-for-agent`. Original dependencies 01. Owner: agent, with the developer owning T-02 and T-04. Claim: none.

Story checks run as Storybook interaction tests in headless Chromium through `pnpm test`, on the task's candidate commit.

- [x] 1.1 T-01 Story tests in the gates. Owner: agent. Blockers: none.
  - **Scope:** pinned `@storybook/addon-vitest`, `@vitest/browser-playwright` and `playwright`; a `storybook` Vitest project; the CI Chromium install step.
  - **Check:**
    - a `play` function on the existing `Wordmark` story passes in `pnpm test`;
    - a deliberately failing assertion makes `pnpm test` fail, then is removed;
    - the pinned versions and Chromium build are recorded.
- [x] 1.2 T-02 Supply references and assets. Owner: developer. Blockers: none.
  - **Scope:**
    - put in-game screenshots (the Powerplay screen, galaxy map, station services and side panels) in `.scratch/design/references/`, which is git-ignored;
    - give the DW3 site's address;
    - put Sintony's Google Fonts WOFF2 files and its OFL text in `packages/web/src/lib/assets/fonts/sintony/`;
    - put Euro Caps and Telegrama, as WOFF2, in `packages/web/src/lib/assets/fonts/`;
    - put the EDAssets insignia, as SVGs named by Power slug, in `packages/web/src/lib/assets/insignia/`. Zachary Hudson's file is named `jerome-archer.svg`. Nakato Kaine has none; T-03 traces it, and the developer later replaced the tracing with the Elite Dangerous Wiki's vector.
  - **Check:** the files are present, and the developer notes where each came from.
- [x] 1.3 T-03 Reference study and Identity page. Owner: agent. Blockers: T-01, T-02.
  - **Scope:**
    - fetch the DW3 pages at `https://distantworlds3.space/`, as reference only;
    - trace Kaine's insignia into `src/lib/assets/insignia/nakato-kaine.svg`;
    - write `docs/design/visual-identity.md` with cited sources;
    - build the Identity story: palette, type scale in the supplied fonts, the roles proposed for Telegrama, Panel, Button, Tile, one Opportunity row and card, the proposed Power accents with contrast ratios, each beside the in-game colour it started from, and the Kaine tracing.
  - **Check:**
    - `nakato-kaine.svg` holds only paths, with no script, event handler, `foreignObject`, external reference or embedded image;
    - the Identity story renders in `pnpm test`;
    - its contrast story test passes for every token and accent pair;
    - every reference consulted is cited with its date.
- [x] 1.4 T-04 Approve the Identity page. Owner: developer. Blockers: T-03.
  - **Requested changes, 11 December 2026:** the states and Kaine's insignia, as the proposal records. Claude revises the Identity page after re-approval, and the developer reviews it again.
  - **Check:** the developer's written approval of the Identity page at a named commit, or their requested changes, recorded in the evidence below. A request for a second hue is a scope change and goes back to specification.
- [x] 1.5 T-05 Theme, fonts and primitives. Owner: agent. Blockers: T-04.
  - **Scope:** hue tokens; self-hosted `@font-face`; Panel, Tile, Divider, Button, TextInput and Badge, as approved.
  - **Check:** story tests for every scenario of V1-10-01, V1-10-02 and V1-10-03.
- [x] 1.6 T-06 Estimates and Data Age. Owner: agent. Blockers: T-05.
  - **Scope:** `Estimate` and `DataAge`, with its tooltip.
  - **Check:** story tests for every scenario of V1-10-04 and V1-10-05.
- [ ] 1.7 T-07 Opportunity table. Owner: agent. Blockers: T-06.
  - **Scope:** `OpportunityTable` for Site and Route fixtures, as a table or as cards.
  - **Check:** story tests for every scenario of V1-10-06 at 1024, 599 and 360 pixels.
- [ ] 1.8 T-08 Insignia and Power accents. Owner: agent. Blockers: T-05.
  - **Scope:** `Insignia` with the Archer substitution and the approved Kaine tracing; the approved `--power-<slug>` tokens on badges and insignia frames.
  - **Check:** story tests for every scenario of V1-10-07 and V1-10-08 across all twelve Powers.
- [ ] 1.9 T-09 Candidate evidence. Owner: agent. Blockers: T-07, T-08.
  - **Check:**
    - every gate in `openspec/casd.toml` run on the candidate commit, with each result recorded here;
    - the stories listed for the developer's V1-10-09 review against the Identity page.

## Evidence

- T-01, 10 December 2026: every gate in `openspec/casd.toml` ran on `e436318` (Linux, CachyOS, Node 26.13.0, pnpm 12.23.0, Docker 29.10.1). Result: passed.
  - **Story tests:** the web suite now holds 3 tests: the existing server test and both `Wordmark` stories with `play` functions, run in headless Chromium.
  - **Deliberate failure:** on the uncommitted tree, before `e436318`, a deliberately wrong `getByText` made the root `pnpm test` exit 1 (`× WithTagline`, 1 failed of 3 in the web suite). It was then removed.
  - **Pinned versions:** `@storybook/addon-vitest` 10.6.9, `@vitest/browser` 5.1.2, `@vitest/browser-playwright` 5.1.2, `playwright` 1.65.2. pnpm installed them under its minimum-release-age policy.
    - `playwright` 1.66.0 came out today, inside that cutoff. `pnpm add` added a `minimumReleaseAgeExclude` for it to `pnpm-workspace.yaml` on its own. That exclusion was reverted rather than relaxing the policy, and 1.65.2 is used instead.
  - **Chromium build observed:** Chrome for Testing 159.0.8154.6 (Playwright's chromium-1255), downloaded to the local Playwright cache. Playwright reports this OS as unsupported and used its fallback build for ubuntu24.04-x64.
  - **CI:** `.github/workflows/ci.yml` installs Chromium before `pnpm test`. That step has not run in CI yet; the first push will exercise it.
  - **Limits:**
    - A local `pnpm test` needs `pnpm --filter @punya/web exec playwright install chromium` once per machine.
    - The addon logs harmless "Failed to resolve dependency: react…" lines from its default pre-bundling list.
- T-02, 11 December 2026: the developer supplied the fonts and insignia, then 26 in-game screenshots (1920×1080, captured on 11 December 2026) in `.scratch/design/references/`, and gave the DW3 address, `https://distantworlds3.space/`. Result: passed.
  - **Screenshots used for the revision:**
    - `Screenshot_20261211_191755.png`, the galaxy map's Powerplay mode, shows all twelve insignia with each Power's colour bar;
    - `Screenshot_20261211_190509.png`, the Powerplay standings, shows Kaine's insignia at about 80 pixels, in the screen's own tint.
  - **Provenance, as the developer gave it:**
    - insignia from EDAssets;
    - Sintony from Google Fonts;
    - Euro Caps from its author's Dafont profile, which says it is free for commercial and personal use;
    - Telegrama listed as free by its author.
  - **Sintony:** at the developer's request, Claude fetched `https://fonts.googleapis.com/css2?family=Sintony:wght@400;700` and the four WOFF2 files it names. Their SHA-256 hashes match the developer's files byte for byte, so only the developer's copies are kept, with that CSS saved beside them as a reference.
  - **Checks, on the uncommitted files:**
    - every supplied font is valid WOFF2 (`wOF2` header);
    - no supplied SVG contains a script, an event handler, a `foreignObject` or an external reference.

    Result: passed.

  - **Not in scope:** the developer's other EDAssets icon sets (activities, codex, ethos, missions, stations) stay uncommitted, at their request.
- T-03, 11 December 2026: every gate in `openspec/casd.toml` ran on `d65d0b2` (Linux, CachyOS, Node 26.13.0, pnpm 12.23.0, Docker 29.10.1, Chromium as recorded for T-01). Result: passed.
  - **Story tests:** the web suite holds 4 tests. The new `Design system/Identity` story renders, finds all twelve insignia by their accessible names, and measures 57 rendered contrast pairs: 5 text tokens on 3 surfaces, 2 on-accent pairs, 3 control borders, the focus ring, and 12 Power accents on 3 surfaces. All meet their thresholds: 4.5:1 for text and accents, 3:1 for borders and the focus ring.
  - **Deliberate failure:** on the uncommitted tree, lowering `--color-text-muted` to OKLCH L 0.36 made the story fail on exactly its three pairs. It was then restored.
  - **Kaine tracing:** `nakato-kaine.svg` holds one `svg` and one `path` element, with no script, event handler, `foreignObject`, external reference or embedded image. Result: passed.
  - **References cited:** `docs/design/visual-identity.md` cites the 26 screenshots by screen, the DW3 home page and stylesheet, the EDAssets insignia and the Google Fonts CSS, all consulted on 11 December 2026.
  - **Visual check:** Claude screenshotted the story at 1280 pixels with Playwright. That showed two insignia rendered as solid squares: Vite inlines small SVGs as data URLs, which an unquoted CSS `url()` breaks. Quoting the URL fixed it before the commit. The story test checks only that each insignia is present and named, not that its mask loads; T-08's tests cover the rendering.
  - **Beyond the plan:**
    - Rendering the type scale needed `tokens.css` and `fonts.css`, which T-05 lists. They are committed as the proposal, and T-05 adopts them once approved, with its requirement tests.
    - Sintony's tilde reads as a minus sign. The page proposes Merit estimates in Telegrama, extending its roles, and shows all three faces for the developer's choice in T-04.
- T-04 requested changes, 11 December 2026: Claude revised the Identity page on `04be97c`. Every gate in `openspec/casd.toml` ran on that commit (same environment as T-03). Result: passed.
  - **States:**
    - hover inverts buttons and tiles to the accent fill with a glow;
    - active and selected take `--color-active-fill` with a three-pixel accent bar down the right edge;
    - focus glows along the accent border, and `--color-accent-bright` is gone;
    - unavailable controls use `--color-disabled` and `--color-disabled-text`, sampled from the Secure Trading tile, and invert on hover.
  - **Contrast:** the story now measures 56 pairs, adding the active fill and both unavailable pairs. All meet their thresholds. Muted text measured 4.34:1 on the active fill, so a selected tile's subtitle uses `--color-text` instead.
  - **Kaine's insignia:** the developer's Elite Dangerous Wiki vector holds one `svg` and one `path` element, with no script, event handler, `foreignObject`, external reference or embedded image. Result: passed.
  - **File page:** the wiki refused Claude's fetch of the file page (HTTP 402), and reading it through the wiki's API was not permitted, so its uploader and stated licence are `untested`.
  - **Visual check:** a Playwright screenshot at 1280 pixels shows every state and all twelve insignia rendering.
- T-04, 11 December 2026: the developer approved the Identity page at `04be97c` in the working conversation by confirming its three open decisions. Result: passed.
  - **Merit estimates in Telegrama:** they fit its role of readouts.
  - **The four lightened accents** (Archon Delaine, Arissa Lavigny-Duval, Edmund Mahon, Zemina Torval): accepted as the solution for WCAG compliance.
  - **Yuri Grom's accent** beside the interface orange: accepted, since the insignia is a contextual clue.
  - **States and Kaine's insignia:** approved earlier the same day, after the review that requested them.
- T-05, 11 December 2026: every gate in `openspec/casd.toml` ran on `d14bc59` (same environment as T-03). Result: passed.
  - **Web suite:** 15 tests, including these story tests for the scenarios of V1-10-01 to V1-10-03:
    - **V1-10-01, the hue changes:** `Design system/Theme`, "Hue drives every colour". Setting `--hue` to 200 changes the border, text and background colours of a Panel, a Button and a Badge, with none left unchanged.
    - **V1-10-01, contrast:** the Identity story measures every text pair and every control or focus border, in 56 pairs.
    - **V1-10-02, fonts:**
      - "Fonts from Punya's origin" finds the computed families Sintony for body text, Euro Caps for a heading, and Telegrama for a `<time>` readout;
      - all three faces load;
      - every font request goes to the page's own origin.
    - **V1-10-03, primitives:**
      - **Button:** focus by Tab, with the accent border and inner glow; Enter and Space each run the action once; hover inverts and glows; the current button shows the active fill and bar.
      - **Tile:** a selected tile is `aria-pressed`, with the active fill and bar, and keeps the bar while focused.
      - **Unavailable:** an unavailable button or tile is grey, inverts its grey on hover, and a click does not run its action.
      - **All six:** a Panel, Button, Tile, TextInput, Badge and Divider each have square corners and 1–2 pixel borders, and the text input works from the keyboard.
  - **Mutation checks,** on the uncommitted tree, each restored afterwards:
    - removing the unavailable-hover rule failed "Unavailable";
    - removing `aria-pressed` failed "Selecting a tile";
    - rounding the Badge failed "Hard edges and thin borders";
    - a fixed Badge background failed "Hue drives every colour".
  - **Found while testing:** a selected tile that also had focus lost its accent bar, because the focus glow replaced it. Focus now keeps the bar on selected tiles and current buttons, and the tile story checks the bar before and after the tile is blurred.
  - **Hover in story tests:** `userEvent.hover` in a play function triggers real CSS `:hover` under the Vitest addon, so the hover states are tested on the browser's own styles.
  - **Limits:**
    - The `Identity` story still imports its own copies of `fonts.css` and `tokens.css`, which is harmless now that `theme.css` loads them globally.
    - Font requests are checked through the Performance API in one story; a page-wide check belongs with the pages in tickets 11 to 13.
- T-06, 11 December 2026: the gates ran on `70a099d`, with `pnpm typecheck` failing on an untyped tuple in the Data Age story. Result: failed. The fix is `b5ef3d9`, on which every gate in `openspec/casd.toml` ran (same environment as T-03). Result: passed.
  - **Web suite:** 30 tests.
  - **V1-10-04:**
    - `Values/Estimate` "Equal bounds" shows `~120`, and "Range" shows `~80–120` in Telegrama;
    - unit tests of `formatEstimate` cover equal bounds, ranges, bounds that round alike, and thousands.
  - **V1-10-05:**
    - **"Tooltip from the keyboard":** Tab focuses the Data Age, a tooltip opens and describes it, and the tooltip lists Origin market 25M, Destination market 2H 14M and System 50M. Escape closes it, with focus kept.
    - **"Tooltip on hover":** it opens on hover and closes on leaving.
    - **"Previous Cycle":** the Data Age carries the "Prev. Cycle" mark, and so does the older input's line in the tooltip but not the newer one's.
  - **Mutation checks,** on the uncommitted tree, each restored afterwards:
    - removing the Escape handler failed "Tooltip from the keyboard";
    - dropping the `~` from single values failed "Equal bounds" and two unit tests;
    - removing the per-input mark failed "Previous Cycle".
  - **Input names:** the tooltip turns the domain's camelCase input keys into sentence case, such as `originMarket` into "Origin market". Friendlier names, if wanted, are a later change.

## Story coverage

Original story IDs: 27, 56. [Story wording and remaining scope](../../adoption/stories.md). Story 56's header placement belongs to commander-setup (ticket 11).
