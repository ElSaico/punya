## Why

Every page in tickets 11, 12 and 13 needs the same visual language and the same building blocks. Without them, each page would invent its own. This change builds Punya's design system, as v1 ticket 10 planned:

- original CSS in the style the v1 spec describes: orange on black from a single hue, hard rectangular panels, glow on hover, a distinct active state, and Power colours only as accents;
- self-hosted fonts;
- the components the pages share, each with Storybook stories and interaction tests.

## What Changes

- **Visual identity:** a study of the Elite Dangerous screens the DW3 pages are modelled on, and of the DW3 site itself, written up and turned into a Storybook Identity page. The developer approves it before any component is built.
- **Theme:** colour tokens derived from one hue variable, Power accent tokens, and Sintony, Euro Caps and Telegrama served from Punya's own origin.
- **Primitives:** panels, tiles, dividers, buttons, inputs and badges.
- **Value displays:** estimates shown as approximate (`~`) values or ranges, and the Data Age with a tooltip listing every input.
- **Opportunity table:** a table at 600px and wider, stacked cards below that, usable down to 360px.
- **Power insignia:**
  - EDAssets artwork for the Powers it covers;
  - Zachary Hudson's insignia for Jerome Archer;
  - for Nakato Kaine, whom EDAssets does not cover, the vector insignia from the Elite Dangerous Wiki.
- **Story tests:** Storybook interaction tests run in `pnpm test`, so the gates enforce them.

### Success condition

At the candidate revision, `pnpm test` runs a story interaction test for every component, and they pass. The tests show:

- the keyboard paths;
- the hue-driven theme;
- the table-to-cards switch at 600px, with no horizontal overflow at 360px;
- the Data Age tooltip;
- the approximate and range values;
- each Power's insignia.

A story test, reading the rendered colours, shows that every text and accent token pair meets WCAG 2.2 AA contrast against the background.

Affected requirements: V1-10-01 to V1-10-09, all new in `design-system`. The imported V1-10-01 to V1-10-04 restated the ticket's bullets. The new requirements replace them with observable behavior. The stories-and-tests clause became the task checks.

### Decisions confirmed by the developer on 10 December 2026

- **The v1 style description is too vague to build an identity from.** The Elite Dangerous screens are the root reference, and DW3 shows how a site has already translated them to the web.
- **Gathering references:**
  - Claude fetches the DW3 site, at the URL the developer gives, as reference only;
  - the developer supplies in-game screenshots (task T-02).
- **Identity checkpoint:** the developer approves the Identity page (task T-04), and the components are then built and reviewed against it. That page also carries the proposed Power accents and the Kaine insignia, so they are approved together.
- **Assets:** the developer supplies the font files and the EDAssets insignia with the references (task T-02).
- **Power colours:** Claude proposes one accent per Power on the Identity page. The developer approves them in T-04.
- **Story tests in the gates:** add `@storybook/addon-vitest`, Vitest browser mode and Playwright Chromium as dev dependencies pinned to exact versions. CI installs Chromium.
- **Accessibility bar:** WCAG 2.2 AA, meaning:
  - 4.5:1 contrast for text;
  - 3:1 for large text, borders and other non-text UI;
  - keyboard operation;
  - visible focus.

### Decisions confirmed by the developer on 11 December 2026

- **Kaine's insignia:** Claude traces it by hand as a single-colour SVG, shaped like the EDAssets files, instead of drawing a placeholder. Superseded on 11 December 2026, below.
- **Power colours:** each accent starts from the Power's colour bar in the galaxy map's Powerplay screenshot, then its lightness is adjusted to meet contrast. The EDAssets files are black-filled, so they carry no colour to sample.
- **DW3 site:** `https://distantworlds3.space/`.

### Decisions from the developer's Identity review, 11 December 2026

- **States follow the game, not a white active state:** V1-10-03 is revised.
  - **Hover:** buttons and tiles invert to the accent fill with dark text, and glow. In the game, the orange fill marks where the cursor sits.
  - **Active or selected:** a raised fill with an accent bar along one edge, as on the commodities market's current Buy button.
  - **Focus:** an accent border glowing inside and out, replacing the outset ring.
  - **Unavailable:** neutral grey, as on the station's unavailable Secure Trading tile. On hover, it inverts like the other states, in grey.
- **Kaine's insignia:** the developer found a vector version on the Elite Dangerous Wiki and replaced the tracing with it. Its file page is `https://elite-dangerous.fandom.com/wiki/Elite_Dangerous_Wiki?file=Nakato_Kaine_vector.svg`.

### Decision from T-05, 11 December 2026

- **Decorative rules are exempt from 3:1:** the approved palette's `--color-line` measures 1.66:1 on the background, while V1-10-01 asked every border token to reach 3:1. Reaching it would need about `#A05631`, much heavier than the approved page. The developer chose to narrow V1-10-01 to borders that identify a control or show its state, as WCAG 1.4.11 does, so panel frames, table rules and dividers keep the dim line.

### Assumptions and alternative readings

- **No copying:** DW3 is consulted for structure, proportion and how it adapts the in-game look. No DW3 file, stylesheet, image or exact colour value is copied. Punya's CSS and SVG stay its own.
- **Screenshots stay local:** the screenshots live in a git-ignored folder, `.scratch/design/references/`. Only the written analysis and the Identity page are committed.
- **Fonts, revised on 11 December 2026:**
  - Sintony is self-hosted from the files Google Fonts serves, mirroring Google's `@font-face` rules (one Latin and one Latin Extended subset per weight, selected by `unicode-range`). Loading it from Google's API was weighed and rejected, because it would expose visitors' addresses to Google.
  - Euro Caps and Telegrama are self-hosted as WOFF2. Telegrama is a tertiary face, in the roles the Identity page assigns it.
- **Single hue:** the identity starts from the ticket's single-hue rule (V1-10-01). If the references show the in-game look needs a second hue, such as a cool secondary, that is a scope change brought back for approval, not decided inside a task.
- **Data shapes:** components take the domain's `Opportunity`, `DataAge` and `MeritRange` types with fixture data. Fetching and ranking real results stays in ticket 12.
- **Header:** the header strip from story 56 belongs to ticket 11. This change delivers the badge and insignia that the header will use.
- **Font licences:** none of these is a reading of a licence text, so a lawyer could read them differently.
  - **Euro Caps:** its author's Dafont profile says all their fonts are free for commercial and personal use (developer, 11 December 2026).
  - **Telegrama:** listed as free by its author (developer, 11 December 2026).
  - **Sintony:** under the SIL Open Font License. Punya serves Google Fonts' own unmodified files, so its Reserved Font Name is not affected.

### Open questions

- **The Kaine file's uploader and stated licence:** not recorded. The wiki refused Claude's fetch of the file page (HTTP 402), and reading it through the wiki's API was not permitted. The insignia is Frontier's artwork whatever the page says, so ADR 0002 applies.

## Capabilities

### New Capabilities

- `design-system`: Punya's visual tokens, fonts and shared components.

## Impact

- `docs/design/visual-identity.md` records the reference study.
- `.gitignore` gains the local references folder.
- `packages/web` gains the theme, components and stories.
- `packages/web` gains pinned dev dependencies for story tests.
- `.github/workflows/ci.yml` gains a Chromium install step.
- No backend change.

Source [ticket 10](../../../../.scratch/v1/issues/10-design-system-storybook.md). Original status `ready-for-agent`. Original dependencies 01. Stories 27 and 56.

## Approval · 10 December 2026

The developer approved requirements V1-10-01 to V1-10-09, the design and tasks T-01 to T-09 in the working conversation, after reviewing revision `eb29651`. The approval accepts the three residual risks in the design's Security section and covers the assumptions listed above.

## Approval · 11 December 2026

The developer re-approved requirements V1-10-01 to V1-10-09, the design and tasks T-01 to T-09 in the working conversation, after reviewing revision `27fb4c9`. The re-approval covers the font revision: Telegrama as a tertiary face, Sintony self-hosted from Google Fonts' files, and the recorded free-use statements. It also accepts the three residual risks in the design's Security section as revised.

## Approval · 11 December 2026, second revision

The developer re-approved requirements V1-10-01 to V1-10-09, the design and tasks T-01 to T-09 in the working conversation, after reviewing revision `3b38556`. The re-approval covers a hand-traced Kaine insignia in place of the placeholder, Power accents that start from the in-game colour bars, and the DW3 address. It also accepts the asset-copyright risk as revised to include the Kaine tracing.

## Approval · 11 December 2026, after the Identity review

The developer re-approved requirements V1-10-01 to V1-10-09, the design and tasks T-01 to T-09 in the working conversation, after reviewing revision `5b4e24c`, with one change: an unavailable button inverts its grey on hover. That change is the only difference between `5b4e24c` and the commit that records this approval, which therefore stands as the reviewed revision. The re-approval covers the game-based states in V1-10-03, the Elite Dangerous Wiki's Kaine insignia in V1-10-07, and the copyright risk as revised.

## Approval · 11 December 2026, during T-05

The developer re-approved requirements V1-10-01 to V1-10-09, the design and tasks T-01 to T-09 in the working conversation, after reviewing revision `ed1f56a`. The re-approval covers narrowing V1-10-01's 3:1 rule to borders and non-text tokens that identify a control or show its state, leaving decorative rules exempt.
