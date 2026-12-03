# Design system and Storybook

Status: ready-for-agent
Blocked by: 01

Our own CSS, inspired by DW3 (no copying DW3's files):
- colour tokens derived from a single hue, with Power colours as accents;
- self-hosted fonts: Sintony for body text, Euro Caps for everything else;
- components: panels, tiles, dividers, buttons and inputs, badges, the Opportunity table (stacked cards below about 600px, usable down to 360px), the Data Age tooltip, `~` and range values, and Power insignia (EDAssets SVGs; Archer uses Hudson's, Kaine a placeholder).

Each component gets stories with fixture data and Storybook interaction tests.
