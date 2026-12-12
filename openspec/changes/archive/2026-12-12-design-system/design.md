## Context

`packages/web` is a SvelteKit 3 app on Svelte 5 runes, with Storybook 10 (`@storybook/sveltekit`, Svelte CSF) and one component, `Wordmark`. Its Vitest config has a single `server` project. Components take domain types from `@punya/domain`.

## Decisions

### References before components

The visual identity comes from references, not from the v1 spec's description alone.

- **Elite Dangerous screens:** the developer supplies screenshots of the Powerplay screen, the galaxy map, station services and the side panels. They are kept in `.scratch/design/references/`, which is git-ignored.
- **DW3 site:** Claude fetches its pages at `https://distantworlds3.space/`, studying layout, proportions and how it adapts the game's look. Copying anything from it is out of scope.
- **Analysis:** `docs/design/visual-identity.md` records what each reference shows (palette behaviour, type, panel anatomy, states, density) and the choice Punya makes for each. Every source is cited with the date it was consulted.
- **Identity page:** `src/lib/theme/Identity.stories.svelte` shows the palette, type scale, Panel, Button, Tile, one Opportunity row and card, the twelve proposed Power accents with their contrast ratios, and the Kaine insignia. The developer approves it, and later components are built and reviewed against it.

### Theme as CSS custom properties from one hue

`src/lib/theme/tokens.css` declares `--hue` and derives every surface, border, text, glow and active colour from it in OKLCH, varying only lightness and chroma. Power accents are separate tokens, `--power-<slug>`, filled in from the accents the developer approves on the Identity page (T-04). Each proposal starts from the Power's colour bar in the galaxy map's Powerplay screenshot, and only its lightness is adjusted until it meets contrast.

**Alternative:** generate the CSS from a TypeScript token table. That adds a build step to prove what the browser computes anyway. The contrast check instead reads computed colours in a browser story test.

### Fonts and insignia as same-origin assets

- **Fonts:** live in `src/lib/assets/fonts/`, all as WOFF2: `EuroCaps.woff2`, `Telegrama.woff2`, and Sintony's four subset files in `sintony/`. `@font-face` rules with `font-display: swap` and system fallbacks load them. Sintony's rules copy the weights and `unicode-range` of `sintony/google-fonts-v17.css`, the Google Fonts CSS kept beside the files as a reference, so a Latin-only page downloads only the Latin subsets.
- **Insignia:** live in `src/lib/assets/insignia/<power-slug>.svg` and are imported through Vite, so they ship hashed from Punya's own origin.
- **Kaine's insignia:** `nakato-kaine.svg` is the vector insignia from the Elite Dangerous Wiki, supplied by the developer. Like the EDAssets files, it is single-colour paths on a transparent background, so `Insignia` treats all twelve the same.
- **Licences:** the OFL text for Sintony sits beside its files, and the EDAssets credit is left to ticket 13's footer.

### Components

They live in `src/lib/components/`, each with a `.stories.svelte` file:

| Component                                                  | Role                           |
| ---------------------------------------------------------- | ------------------------------ |
| `Panel`, `Tile`, `Divider`, `Button`, `TextInput`, `Badge` | primitives                     |
| `Estimate`                                                 | `~` values and ranges          |
| `DataAge`                                                  | oldest input, with the tooltip |
| `OpportunityTable`                                         | table or cards                 |
| `Insignia`                                                 | a Power's artwork              |

**Responsive switch:** `OpportunityTable` uses a CSS container query at 600px. It responds to the space it is given rather than the viewport, so it works inside any page layout.

**Tooltip:** `DataAge` uses its own `aria-describedby` tooltip rather than the native `title`, which neither keyboard nor touch users can open.

### Story tests in the gates

Add these as `devDependencies` of `packages/web`, pinned to exact versions matching the installed Storybook and Vitest majors:

- `@storybook/addon-vitest`
- `@vitest/browser-playwright`
- `playwright`

`vite.config.ts` gains a `storybook` test project that runs every story's `play` function in headless Chromium. `pnpm test` therefore runs them. CI gains one step before the tests: `pnpm --filter @punya/web exec playwright install --with-deps chromium`.

**Alternative:** Playwright end-to-end tests against the app. That is seam 3 in the v1 spec, and it belongs with the pages in ticket 12.

## Security

No runtime trust boundary changes: the site requests no third-party fonts or images, so it makes fewer outside requests than a hosted-font setup would. The change adds one outbound path, in CI and on developer machines.

- **What is protected:** the integrity of the CI runner and of developer machines.
- **What can reach each new component:**
  - Playwright's browser download contacts the Playwright CDN from CI and developer machines.
  - Claude fetches the DW3 site once for the reference study, reading pages as text.
  - Nothing reaches inward.
- **Each hop:** HTTPS to the Playwright CDN. The `playwright` package version pins the browser build it fetches.
- **Pinned defaults, observed on —:** none yet. T-01 records the pinned versions and the Chromium build it observes.
- **Residual risks, accepted by the developer on 11 December 2026, and as revised at `3b38556` and `5b4e24c`:**
  - **Supply chain:** a compromised dev dependency or browser download could run code in CI. Exact pins and the lockfile's supply-chain check limit this.
  - **Asset copyright:** the supplied assets carry third-party rights.
    - ADR 0002 limits the use of the EDAssets insignia, and of the Elite Dangerous Wiki's vector of Kaine's insignia, to non-commercial. Both are Frontier's artwork.
    - The free-use statements for Euro Caps and Telegrama are their authors' word, not a licence text.
  - **Derivative look:** following the game and DW3 closely risks a look too close to someone else's. Copying no files or exact values limits this, and so does the developer's review of the Identity page.

## Prerequisites

The hold is lifted, and dependency 01 is resolved.

Source [ticket 10](../../../../.scratch/v1/issues/10-design-system-storybook.md).
