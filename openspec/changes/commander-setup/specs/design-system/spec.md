## MODIFIED Requirements

### Requirement: V1-10-03

Panels, tiles, dividers, buttons, inputs and badges SHALL use hard rectangular edges and 1 to 2 pixel borders. On hover, interactive ones SHALL invert to an accent fill with a glow; text inputs SHALL only glow at the border. Active or selected ones SHALL take a raised fill with an accent bar on one edge. Keyboard focus SHALL show an accent border glowing inside and out. Unavailable ones SHALL turn neutral grey and, except text inputs, invert it on hover. All SHALL work from the keyboard alone.

#### Scenario: A button is used from the keyboard

- **WHEN** a commander tabs to a button and presses Enter or Space
- **THEN** the button shows a visible focus indicator and its action runs once for each press

#### Scenario: A tile is selected

- **WHEN** a commander selects a tile
- **THEN** it takes the raised fill with an accent bar along one edge, and reports itself as selected to assistive technology

#### Scenario: A button is unavailable

- **WHEN** a button's action is unavailable
- **THEN** it shows neutral grey, inverts that grey on hover, and cannot be activated

#### Scenario: A text input is hovered

- **WHEN** a commander points at a text input
- **THEN** it keeps its fill and text colours, and its accent border glows outward

#### Scenario: An unavailable text input is hovered

- **WHEN** a commander points at an unavailable text input
- **THEN** it stays neutral grey
