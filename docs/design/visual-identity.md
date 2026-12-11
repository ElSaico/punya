# Visual identity: reference study

This study grounds Punya's look in the Elite Dangerous interface and in one site that has already adapted it to the web. It records what each reference shows and the choice Punya makes. The result is the Storybook Identity page, `packages/web/src/lib/theme/Identity.stories.svelte`, which the developer approves before any component is built (design-system T-04).

Nothing is copied from DW3: no file, stylesheet, image or exact value. Colours come from the game's own screens, sampled from the developer's screenshots and then adjusted.

## Sources

All consulted on 11 December 2026.

- **In-game screenshots,** 26 captures at 1920×1080, taken by the developer the same day and kept out of Git in `.scratch/design/references/`:
  - station services, the Universal Cartographics sell list, and the commodities market, empty and with its filter dialog (`…183913`, `…190746`, `…191420`, `…190834`);
  - the right-hand ship panel: modules, fire groups, inventory, synthesis, storage, factions, reputation and session log (`…185556` to `…190005`, `…190352`, `…190442`);
  - the left-hand navigation panel: navigation, contacts and Powerplay assignments (`…190136` to `…190210`);
  - the hangar's SRV and vessel panels (`…190039`, `…190055`);
  - the galaxy map, realistic and with bookmarks (`…190252`, `…190309`), and in Powerplay mode with all twelve Powers (`…191755`);
  - the Powerplay screens: standings, Your Power and overview (`…190509` to `…190601`);
  - the Codex: Powerplay activities and the Pilot's Handbook grid (`…190633`, `…190651`).
- **DW3,** `https://distantworlds3.space/`: the home page and its stylesheet, `/usersc/templates/dw3/assets/css/style.min.css`, read for structure only.
- **EDAssets** insignia, supplied by the developer in `packages/web/src/lib/assets/insignia/`.
- **Google Fonts CSS** for Sintony v17, kept as `packages/web/src/lib/assets/fonts/sintony/google-fonts-v17.css`.

## Findings and choices

### Palette

- **The game:** one saturated orange, sampled at `#FF6F00` on selected rows and the scroll bar, carries every interactive element. Surfaces are the same hue at low lightness: rows and buttons sample near `#210E00`, tiles and dialogs near `#381602`. The page behind is near-neutral black. Running text is neutral light grey (`#B5B4B4`), and titles are white. Secondary text is a dim orange.
- **DW3:** the same orange-on-black scheme, with a few extra named colours (gold, turquoise links, red).
- **Punya:** one hue, `--hue: 46`, which is the game orange's OKLCH hue. Surfaces, lines, text and accents vary only lightness and chroma. Body text keeps a faint warmth, near the game's neutral grey. DW3's turquoise links and gold are not taken up, because V1-10-01 allows one hue; links use the accent orange.

### Type

- **The game** sets almost everything in one squared, wide sans in capitals, with Sintony-like mixed case for longer descriptions (the Codex, the Powerplay overview). The clock and date stand apart from the panel text.
- **DW3** sets headings, buttons and inputs in Eurostile, running text in Sintony, and Telegrama only for readouts: the countdown, the player counters, the date and time, and call signs.
- **Punya:**
  - Euro Caps, in capitals, for headings, labels and controls;
  - Sintony for running text;
  - Telegrama for readouts: the Data Age, the Cycle countdown, timestamps and Merit estimates.
- **Estimates:** they go in Telegrama because Sintony's tilde is flat enough to read `~120` as `-120`, and Euro Caps raises it like an accent. The Identity page shows the three side by side.

### Panels and density

- **The game:**
  - panels are hard-edged rectangles with a thin orange frame, a capitalised title and a rule under it;
  - lists are rows of equal height on a slightly lighter surface, separated by gaps rather than lines;
  - station services are a grid of large tiles, each with an icon, a title and a dim subtitle.
- **DW3** follows the same anatomy: bordered panels, grids of linked tiles, 1–2 px borders and a thick left border to mark a highlighted block.
- **Punya:**
  - panels have square corners, a one-pixel line border and a raised header strip;
  - Opportunities are table rows on the surface colour with a ruled header;
  - cards carry a three-pixel accent rule down their left side.

### States

- **The game:** the selected row or tile fills with the orange, and its text turns dark. Hovered items brighten.
- **DW3:** a hovered button fills with orange and glows, and its text turns black. A hovered panel gains an orange border glowing inside and out. An active bordered element turns white.
- **Punya:**
  - **hover:** a button fills with the accent and glows; a tile's border glows inside and out;
  - **active:** a button turns white;
  - **selected:** a tile fills with the accent, with dark text;
  - **focus:** a two-pixel ring in the bright accent, offset from the element.

### Power accents

The galaxy map's Powerplay mode (`…191755`) draws a colour bar under each Power's portrait. Each accent starts from that bar. Where a bar falls short of 4.5:1 on Punya's raised surface, it is lightened in OKLCH, keeping hue and chroma within the sRGB gamut:

| Power                | In-game   | Punya                         |
| -------------------- | --------- | ----------------------------- |
| Aisling Duval        | `#01B2FD` | unchanged                     |
| Archon Delaine       | `#FF0000` | lightened to OKLCH L 0.66     |
| Arissa Lavigny-Duval | `#9E01FC` | lightened to OKLCH L 0.655    |
| Denton Patreus       | `#1DD3D4` | unchanged                     |
| Edmund Mahon         | `#00960C` | lightened to OKLCH L 0.612    |
| Felicia Winters      | `#FF9E00` | unchanged                     |
| Jerome Archer        | `#FF01FE` | unchanged                     |
| Li Yong-Rui          | `#00FE77` | unchanged                     |
| Nakato Kaine         | `#9CFF01` | unchanged                     |
| Pranav Antal         | `#FFF600` | unchanged                     |
| Yuri Grom            | `#FF6301` | unchanged; close to the theme |
| Zemina Torval        | `#0062FE` | lightened to OKLCH L 0.638    |

Yuri Grom's orange is within four degrees of the interface hue. His insignia, always shown beside the accent, tells the two apart.

### Insignia

- **EDAssets** files are single-colour black paths. Punya uses each as a CSS mask filled with the Power's accent, so one file serves every colour.
- **Jerome Archer** uses Zachary Hudson's insignia, which the galaxy map also shows for him.
- **Nakato Kaine** has no EDAssets file. `nakato-kaine.svg` was traced by hand from the 80-pixel insignia in the Powerplay standings (`…190509`). It is nine polygons: three pyramid faces inside a broken hexagonal ring. Fine details are a reading of the pixels; the developer judges the tracing on the Identity page.
