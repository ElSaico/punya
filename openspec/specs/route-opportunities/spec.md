# route-opportunities Specification

## Purpose

Specify how Punya finds Route candidates for Power Commodities, Trade and Mining in the stored game data, and what each candidate tells its consumers.

## Requirements

### Requirement: V1-09-01

The API SHALL answer `GET /activities/{power-commodities,trade,mining}/opportunities` with the resolved Reference System and a list of Route candidates. It SHALL accept the same query parameters as the Site endpoint: `power`, `ref`, `maxDistance`, an optional `maxAge` in days (default 7) and an optional `pad` of S, M or L. It SHALL give the same error responses and caching as the Site endpoint.

#### Scenario: A query parameter is invalid

- **WHEN** a Route search gives an unknown Power, a non-positive `maxDistance` or `maxAge`, or a `pad` other than S, M or L
- **THEN** the API answers 400 with an error naming the parameter, as the Site endpoint does

#### Scenario: The Reference System cannot be resolved

- **WHEN** no system has the `ref` name, or EDSM and Spansh cannot be reached to resolve it
- **THEN** the API answers 404 or 502 respectively, as the Site endpoint does

### Requirement: V1-09-02

A Route candidate SHALL have both its origin and destination systems within `maxDistance` of the Reference System. The domain's Route eligibility SHALL decide whether it earns Merits for the Pledged Power, which includes requiring a Supporting System origin for Acquisition.

#### Scenario: The origin lies beyond maxDistance

- **WHEN** a pairing's destination is within `maxDistance` but its origin is not
- **THEN** the pairing is not returned

#### Scenario: An Acquisition origin is not a Supporting System

- **WHEN** the destination is an Unoccupied system and the origin system is not a Supporting System of the Pledged Power covering it
- **THEN** the pairing is not returned

### Requirement: V1-09-03

Each Route Activity SHALL pair its own kind of ends:

- **Power Commodities:** two stations that both offer a Power Contact.
- **Trade:** an origin market with stock of a commodity and a destination market with demand for it. The candidate is the commodity with the most profit per ton, and it qualifies only at 40% profit or more.
- **Mining:** a ring with a hotspot for a commodity and a market with demand for it. For Reinforcement and Undermining, both are in the same system.

#### Scenario: Trade profit at the threshold

- **WHEN** the best commodity between two markets earns a profit of 39%, and between two other markets 40%
- **THEN** only the 40% pairing is returned

#### Scenario: A Mining Reinforcement ring is in another system

- **WHEN** a Friendly System's market buys a hotspot's commodity, but the ring is in a different system
- **THEN** the pairing is not returned for Reinforcement

#### Scenario: A station lacks a Power Contact

- **WHEN** a station that would otherwise be a Power Commodities origin or destination offers no Power Contact
- **THEN** no Power Commodities Route uses that station

### Requirement: V1-09-04

When `pad` is given, Route candidates SHALL exclude every station whose largest landing pad is smaller than `pad` or unknown. Each destination SHALL keep at most three origins: those with the greatest profit per ton for Trade, the highest sale price per ton for Mining, and the shortest origin-to-destination distance for Power Commodities. Ties SHALL go to the shorter origin-to-destination distance.

#### Scenario: Four eligible Trade origins share a destination

- **WHEN** four eligible Trade origins can supply the same destination
- **THEN** only the three with the greatest profit per ton are returned for it

#### Scenario: The ship needs a large pad

- **WHEN** a search gives `pad=L`, and one candidate station has a medium pad while another's pad is unknown
- **THEN** neither station is a Route end

#### Scenario: No pad is given

- **WHEN** a search leaves out `pad`
- **THEN** stations of every pad size, including unknown, can be Route ends

### Requirement: V1-09-05

Every input that contributes to a Route candidate SHALL have been observed within `maxAge`. The inputs are:

- both systems;
- the origin station or ring, and its hotspot;
- the destination station;
- each market snapshot used;
- the Supporting System, where Acquisition rests on one;
- the Stronghold Carrier, where its presence or absence decides an Undermining pairing.

#### Scenario: The destination market is stale

- **WHEN** a Trade pairing's destination market snapshot is older than `maxAge`
- **THEN** the pairing is not returned

#### Scenario: All inputs are fresh

- **WHEN** every input of an eligible pairing was observed within `maxAge`
- **THEN** the candidate's observation times include an entry for each input listed in this requirement that applies to it

### Requirement: V1-09-06

A Route response SHALL hold at most 500 candidates. They SHALL be ordered by the destination's distance from the Reference System, then by the origin cap measure.

#### Scenario: More than 500 eligible candidates exist

- **WHEN** more than 500 eligible candidates lie within `maxDistance`
- **THEN** the response holds 500 of them, those with the nearest destinations, in that order

### Requirement: V1-09-07

Each Route candidate SHALL carry:

- the origin's name, kind (station or ring), system and distance from the Reference System;
- the destination station's name, system and distance from the Reference System;
- the distance between the two systems;
- for Trade and Mining, the commodity and its credits per ton;
- for Trade, the profit ratio;
- when each contributing input was observed.

#### Scenario: A Trade search returns both ends and both distances

- **WHEN** a Trade search finds an eligible pairing
- **THEN** the candidate names the origin and destination stations with their systems, their distances from the Reference System, the distance between them, the commodity, the profit per ton, the profit ratio, and an observation time for each input

### Requirement: V1-09-08

Fleet carriers and Stronghold Carriers SHALL never be Route ends.

#### Scenario: A fleet carrier offers the best Trade price

- **WHEN** a fleet carrier's market would make the most profitable Trade destination
- **THEN** the carrier is not returned as an end
