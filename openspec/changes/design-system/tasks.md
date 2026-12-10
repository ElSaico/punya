## 1. Design system

Source [ticket 10](../../../.scratch/v1/issues/10-design-system-storybook.md). Original status `ready-for-agent`. Original dependencies 01. Owner: agent, with the developer owning T-05 and T-07. Claim: none.

Story checks run as Storybook interaction tests in headless Chromium through `pnpm test`, on the task's candidate commit.

- [ ] 1.1 T-01 Story tests in the gates. Owner: agent. Blockers: none.
  - **Scope:** pinned `@storybook/addon-vitest`, `@vitest/browser-playwright` and `playwright`; a `storybook` Vitest project; the CI Chromium install step.
  - **Check:**
    - a `play` function on the existing `Wordmark` story passes in `pnpm test`;
    - a deliberately failing assertion makes `pnpm test` fail, then is removed;
    - the pinned versions and Chromium build are recorded.
- [ ] 1.2 T-02 Theme and primitives. Owner: agent. Blockers: T-01.
  - **Scope:** hue tokens; `@font-face` with fallbacks; Panel, Tile, Divider, Button, TextInput and Badge.
  - **Check:** story tests for:
    - every scenario of V1-10-01, including contrast computed from rendered tokens;
    - every scenario of V1-10-03.
- [ ] 1.3 T-03 Estimates and Data Age. Owner: agent. Blockers: T-02.
  - **Scope:** `Estimate` and `DataAge`, with its tooltip.
  - **Check:** story tests for every scenario of V1-10-04 and V1-10-05.
- [ ] 1.4 T-04 Opportunity table. Owner: agent. Blockers: T-03.
  - **Scope:** `OpportunityTable` for Site and Route fixtures, as a table or as cards.
  - **Check:** story tests for every scenario of V1-10-06 at 1024, 599 and 360 pixels.
- [ ] 1.5 T-05 Supply the assets. Owner: developer. Blockers: none.
  - **Scope:**
    - put Sintony's WOFF2 files and its OFL text in `packages/web/src/lib/assets/fonts/sintony/`;
    - put Euro Caps's files in `packages/web/src/lib/assets/fonts/euro-caps/`;
    - put the EDAssets insignia, as SVGs named by Power slug, in `packages/web/src/lib/assets/insignia/`. Zachary Hudson's file is named `jerome-archer.svg`. Nakato Kaine has none.
  - **Check:** the files are present in the working tree, and the developer notes where each came from.
- [ ] 1.6 T-06 Fonts, insignia and proposed accents. Owner: agent. Blockers: T-02, T-05.
  - **Scope:**
    - wire the supplied fonts;
    - build `Insignia` and the Kaine placeholder;
    - sample one accent per Power from the insignia, adjust any that fail contrast, and record the table with its contrast ratios and the placeholder's look in the evidence below.
  - **Check:** story tests for the V1-10-02 and V1-10-07 scenarios.
- [ ] 1.7 T-07 Approve the accents and the Kaine placeholder. Owner: developer. Blockers: T-06.
  - **Check:** the developer's written approval of the recorded table, or their changes, noted in the evidence below.
- [ ] 1.8 T-08 Power accents on badges. Owner: agent. Blockers: T-07.
  - **Scope:** the approved `--power-<slug>` tokens on badges and insignia frames.
  - **Check:** story tests for the V1-10-08 scenario across all twelve Powers.
- [ ] 1.9 T-09 Candidate evidence. Owner: agent. Blockers: T-04, T-08.
  - **Check:** every gate in `openspec/casd.toml` run on the candidate commit, with each result recorded here.

## Evidence

## Story coverage

Original story IDs: 27, 56. [Story wording and remaining scope](../../adoption/stories.md). Story 56's header placement belongs to commander-setup (ticket 11).
