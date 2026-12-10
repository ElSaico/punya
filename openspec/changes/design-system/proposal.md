## Why

Every page in tickets 11, 12 and 13 needs the same visual language and the same building blocks. Without them, each page would invent its own. This change builds Punya's design system, as v1 ticket 10 planned:

- original CSS in the style the v1 spec describes: orange on black from a single hue, hard rectangular panels, glow on hover, a white active state, and Power colours only as accents;
- self-hosted fonts;
- the components the pages share, each with Storybook stories and interaction tests.

## What Changes

- **Theme:** colour tokens derived from one hue variable, Power accent tokens, and Sintony and Euro Caps served from Punya's own origin.
- **Primitives:** panels, tiles, dividers, buttons, inputs and badges.
- **Value displays:** estimates shown as approximate (`~`) values or ranges, and the Data Age with a tooltip listing every input.
- **Opportunity table:** a table at 600px and wider, stacked cards below that, usable down to 360px.
- **Power insignia:**
  - EDAssets artwork for the Powers it covers;
  - Zachary Hudson's insignia for Jerome Archer;
  - a placeholder of our own for Nakato Kaine.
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

Affected requirements: V1-10-01 to V1-10-08, all new in `design-system`. The imported V1-10-01 to V1-10-04 restated the ticket's bullets. The new requirements replace them with observable behavior. The stories-and-tests clause became the task checks.

### Decisions confirmed by the developer on 10 December 2026

- **Assets:** the developer supplies the font files and the EDAssets insignia (task T-05). Until then, components use fallback fonts and an empty insignia frame.
- **Power colours:** Claude proposes one accent per Power, sampled from the supplied insignia and adjusted to meet contrast. The developer approves the table (task T-07) before it is applied.
- **Story tests in the gates:** add `@storybook/addon-vitest`, Vitest browser mode and Playwright Chromium as dev dependencies pinned to exact versions. CI installs Chromium.
- **Accessibility bar:** WCAG 2.2 AA, meaning:
  - 4.5:1 contrast for text;
  - 3:1 for large text, borders and other non-text UI;
  - keyboard operation;
  - visible focus.

### Assumptions and alternative readings

- **What "inspired by DW3" means:** the v1 spec's description of Distant Worlds 3, quoted under Why. No DW3 file, colour value or asset is copied or consulted beyond that description.
- **Data shapes:** components take the domain's `Opportunity`, `DataAge` and `MeritRange` types with fixture data. Fetching and ranking real results stays in ticket 12.
- **Header:** the header strip from story 56 belongs to ticket 11. This change delivers the badge and insignia that the header will use.
- **Euro Caps licence:** it has no explicit web-font licence. The v1 spec accepted it because other community sites have used it for years. This change keeps that decision.

### Open questions

- **Kaine placeholder design:** a plain geometric mark in Kaine's accent, shown for approval with the colour table in T-07.

## Capabilities

### New Capabilities

- `design-system`: Punya's visual tokens, fonts and shared components.

## Impact

- `packages/web` gains the theme, components and stories.
- `packages/web` gains pinned dev dependencies for story tests.
- `.github/workflows/ci.yml` gains a Chromium install step.
- No backend change.

Source [ticket 10](../../../.scratch/v1/issues/10-design-system-storybook.md). Original status `ready-for-agent`. Original dependencies 01. Stories 27 and 56.
