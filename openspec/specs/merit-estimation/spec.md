# Merit Estimation

## Purpose

Capture the adopted merit estimation contract for Punya.

## Requirements

### Requirement: MER-01

The calculator SHALL return per-unit rates, applicable quantity projections, sources and confidence from the versioned formula table.

#### Scenario: A load is capped by an interpolated power commodity allowance

- **WHEN** a load is capped by an interpolated power commodity allowance
- **THEN** the projection reflects the cap and low confidence. Resistance spans −20% to +30%. Rank merit perks lack a supported source.

[Evidence](../../../packages/domain/src/estimate-merits.test.ts)

### Requirement: MER-02

Megaship Scanning SHALL project one visit, counting two Uplinks for a Lowell-class vessel and one otherwise. The payout assumption is once per Cycle per Uplink.

#### Scenario: A Lowell-class signal is ranked

- **WHEN** a Lowell-class signal is ranked
- **THEN** the estimate counts two Uplinks. Payout at the attacked HDR-617, HLD-667 and SHP-391 wrecks remains unverified.

[Evidence](../../../packages/domain/src/megaships.test.ts)

### Requirement: MER-03

The estimator SHALL apply the Preferred Activity adjustment and Control Point rounding, then Control Point penalties, then the conversion and additive Merit modifiers.

#### Scenario: Reproduce the reference card’s ship scan

- **WHEN** a pledged Nakato Kaine commander scans one ship under the Reinforcement conditions in the reference fixture
- **THEN** the projection spans 16 to 26 Merits. A hack or scan rounds per action. Tons and credits round per load.

#### Scenario: Estimate an unsupported perk

- **WHEN** no source establishes a rank Merit perk
- **THEN** the calculator leaves it out. The commodity allowance model uses reported anchors of 15, 60 and 250 at ranks 1, 12 and 100 and marks a binding interpolation as low confidence.

[Worked examples and confidence tests](../../../packages/domain/src/estimate-merits.test.ts)
