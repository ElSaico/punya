## Purpose

Let a commander set up who they are in Powerplay (Pledged Power, Reference System, rank and Ship Profiles) once, in their own browser, and see that context and the Activities open to them on every page.

## ADDED Requirements

### Requirement: V1-11-01

The Commander panel SHALL let a commander set a Pledged Power, a Reference System, an optional rank and one or more Ship Profiles with exactly one active, and keep them in the browser's `localStorage` with no account. A Ship Profile has a name, a landing pad size (S, M or L), a cargo capacity in tons (a whole number of 0 or more) and a jump range in light years (above 0). Rank is a whole number of 1 or more, or unset. A Reference System is saved only once the API resolves its exact name.

#### Scenario: Settings survive a reload

- **WHEN** a commander picks a Pledged Power, sets a Reference System and rank, adds two Ship Profiles, marks the second active and reloads the page
- **THEN** the panel shows the same Pledged Power, Reference System, rank and Ship Profiles, with the second still active.

#### Scenario: Autocomplete suggests stored systems

- **WHEN** a commander types the start of a system name in the Reference System input
- **THEN** the input lists the API's suggestions for that prefix, and choosing one sets the Reference System.

#### Scenario: An unknown system is not saved

- **WHEN** a commander enters a Reference System name that the API cannot resolve
- **THEN** the panel says the system was not found, and the saved Reference System does not change.

#### Scenario: Rank is left blank

- **WHEN** a commander clears the rank input
- **THEN** rank is saved as unset, not as zero.

#### Scenario: An invalid Ship Profile value is entered

- **WHEN** a commander enters a negative cargo capacity, a jump range of zero or less, or a fractional rank
- **THEN** the panel shows what is wrong next to the field, and keeps the last valid value saved.

#### Scenario: The active Ship Profile is deleted

- **WHEN** a commander deletes the active Ship Profile while others remain
- **THEN** the first remaining Ship Profile becomes active.

### Requirement: V1-11-02

The Commander panel SHALL export every setting to a JSON file, and import such a file, replacing every setting after the commander confirms. A file that is not valid settings SHALL change nothing.

#### Scenario: Settings move between browsers

- **WHEN** a commander exports their settings, then imports that file in a browser with other settings and confirms
- **THEN** that browser holds exactly the exported settings.

#### Scenario: The commander cancels an import

- **WHEN** a commander chooses a valid file and then declines the confirmation
- **THEN** the settings do not change.

#### Scenario: An invalid file is imported

- **WHEN** a commander imports a file that is not JSON, or whose content is not a valid settings record
- **THEN** the panel says the file could not be read, and the settings do not change.

### Requirement: V1-11-03

The home page SHALL show one tile per v1 Activity, each listing the Operations that Activity serves for the Pledged Power. Until the Activity pages exist, the tiles SHALL be shown in the unavailable state and SHALL not be activatable.

#### Scenario: The tile board for a Pledged Power

- **WHEN** a commander with a Pledged Power opens the home page
- **THEN** a tile appears for each v1 Activity, listing the Operations that Activity serves for that Power, and none of them can be activated.

#### Scenario: The Pledged Power changes

- **WHEN** the commander changes their Pledged Power
- **THEN** every tile lists the Operations for the new Power.

### Requirement: V1-11-04

Every page SHALL show a header strip with:

- the Pledged Power, with its insignia and accent colour;
- the Reference System;
- the active Ship Profile's name;
- a countdown to the next Cycle tick.

The Pledged Power SHALL be changeable from the header.

#### Scenario: The header shows the commander's context

- **WHEN** a commander with saved settings opens any page
- **THEN** the header shows their Pledged Power with its insignia and accent, their Reference System, the active Ship Profile's name, and the time left until the next Cycle tick.

#### Scenario: The countdown reaches the tick

- **WHEN** the countdown passes the Cycle tick
- **THEN** it counts down to the following tick.

#### Scenario: The Power is switched from the header

- **WHEN** a commander picks another Power in the header
- **THEN** the new Power is saved, and the header and the rest of the page show it.

#### Scenario: Settings are incomplete

- **WHEN** no Reference System or no Ship Profile has been set
- **THEN** the header says that part is not set, and offers a way to the Commander panel.

### Requirement: V1-11-05

A visitor without a Pledged Power SHALL be kept on the home page until they pick one.

#### Scenario: An unpledged visitor opens another page

- **WHEN** a visitor without a Pledged Power opens any page other than home
- **THEN** they are taken to the home page, which asks them to pick a Power.

#### Scenario: A pledged commander opens another page

- **WHEN** a commander with a Pledged Power opens another page
- **THEN** that page opens.
