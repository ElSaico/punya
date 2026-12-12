# design-system Specification

## Purpose

Specify Punya's visual tokens, self-hosted fonts and the shared components every page is built from, with the accessibility bar they meet.

## Requirements

### Requirement: V1-10-01

Every colour in the theme SHALL derive from a single hue variable, except the Power accents. Changing that variable SHALL recolour every component. Text tokens SHALL meet 4.5:1 contrast against the background they are used on. Borders and other non-text tokens that identify a control or show its state SHALL meet 3:1. Decorative rules, such as panel frames, table rules and dividers, are exempt, as in WCAG 1.4.11.

#### Scenario: The hue changes

- **WHEN** a story renders a panel, a button and a badge, then sets the hue variable to another value
- **THEN** their border, text and background colours all change, and none keeps its previous value

#### Scenario: A token pair is checked for contrast

- **WHEN** the contrast of each text token, and of each non-text token that identifies a control or its state, is computed against its background token
- **THEN** every text pair reaches 4.5:1 and every such non-text pair reaches 3:1

### Requirement: V1-10-02

Body text SHALL use Sintony. Telegrama SHALL be used only in the roles the approved Identity page assigns it, and all other text SHALL use Euro Caps. All three SHALL be served from Punya's own origin, so rendering any page or story SHALL request no font from another origin.

#### Scenario: A story renders text

- **WHEN** a story renders body text, a heading and an element in a role the Identity page gives Telegrama
- **THEN** their computed font families start with Sintony, Euro Caps and Telegrama respectively, and every font request goes to Punya's own origin

### Requirement: V1-10-03

Panels, tiles, dividers, buttons, inputs and badges SHALL use hard rectangular edges with 1 to 2 pixel borders. Interactive ones SHALL invert to an accent fill with a glow on hover. When active or selected, they SHALL take a raised fill with an accent bar along one edge. Keyboard focus SHALL show an accent border glowing inside and out. Unavailable ones SHALL turn neutral grey, and invert that grey on hover. All SHALL work from the keyboard alone.

#### Scenario: A button is used from the keyboard

- **WHEN** a commander tabs to a button and presses Enter or Space
- **THEN** the button shows a visible focus indicator and its action runs once for each press

#### Scenario: A tile is selected

- **WHEN** a commander selects a tile
- **THEN** it takes the raised fill with an accent bar along one edge, and reports itself as selected to assistive technology

#### Scenario: A button is unavailable

- **WHEN** a button's action is unavailable
- **THEN** it shows neutral grey, inverts that grey on hover, and cannot be activated

### Requirement: V1-10-04

Every Merit estimate SHALL be shown as approximate. A single value SHALL show as `~` followed by the value. A range SHALL show as `~` followed by its minimum and maximum. No estimate SHALL ever show without the `~`.

#### Scenario: An estimate has equal bounds

- **WHEN** a Merit Range has the same minimum and maximum, such as 120
- **THEN** it shows as `~120`

#### Scenario: An estimate is a range

- **WHEN** a Merit Range runs from 80 to 120
- **THEN** it shows as `~80–120`

### Requirement: V1-10-05

The Data Age display SHALL show the age of the oldest input. It SHALL mark previous-Cycle data. It SHALL open a tooltip listing every input with its age on hover and on keyboard focus, and Escape SHALL close that tooltip.

#### Scenario: The tooltip opens from the keyboard

- **WHEN** a commander tabs to a Data Age with three inputs
- **THEN** a tooltip opens listing all three inputs with their ages, and it closes when they press Escape

#### Scenario: An input predates the current Cycle

- **WHEN** an input was observed before the current Cycle began
- **THEN** the Data Age and that input's line in the tooltip carry the previous-Cycle mark

### Requirement: V1-10-06

The Opportunity table SHALL show, for each Opportunity:

- its Site, or its Route's origin and destination;
- its system;
- its Operation, with Contested Systems flagged;
- its distance and jumps;
- its Merit Rate and any Merit Projection;
- its Confidence;
- its Data Age.

It SHALL lay these out as a table at 600 pixels wide and above, and as stacked cards below that, with no horizontal scrolling down to 360 pixels.

#### Scenario: The table is narrow

- **WHEN** the table with Site and Route Opportunities renders 360 pixels wide
- **THEN** each Opportunity is a card showing every field above, a Route card names both ends, and the page does not scroll horizontally

#### Scenario: The table is wide

- **WHEN** the same Opportunities render 1024 pixels wide
- **THEN** they form a table with one row per Opportunity and a column header for each field

### Requirement: V1-10-07

The Power insignia SHALL show the EDAssets artwork for each Power it covers. It SHALL show Zachary Hudson's insignia for Jerome Archer, and for Nakato Kaine, whom EDAssets does not cover, the vector insignia from the Elite Dangerous Wiki. Each insignia SHALL be named by its Power for assistive technology.

#### Scenario: Every Power is rendered

- **WHEN** a story renders the insignia of all twelve Powers
- **THEN** each shows an image served from Punya's own origin, accessibly named after its Power; Jerome Archer's is Zachary Hudson's artwork and Nakato Kaine's is the Elite Dangerous Wiki's vector insignia

### Requirement: V1-10-08

Each Power SHALL have one accent colour, approved by the developer. A badge or insignia frame for a Power SHALL use only that Power's accent. Each accent SHALL meet 3:1 contrast against the background, and 4.5:1 wherever it colours text.

#### Scenario: A Power badge renders

- **WHEN** a badge for Denton Patreus renders
- **THEN** its accent is Patreus's approved colour, and its text meets 4.5:1 contrast

### Requirement: V1-10-09

Punya's components SHALL follow the Identity page the developer approved. That page sets out the palette, type scale, panel, button, tile, table row and card, derived from the Elite Dangerous screens and the DW3 site.

#### Scenario: A component is reviewed

- **WHEN** the developer reviews a component's stories against the approved Identity page at acceptance
- **THEN** its colours, type, edges and states match the page, or the difference is recorded and approved
