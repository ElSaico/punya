# Activity Eligibility

## Purpose

Capture the adopted activity eligibility contract for Punya.

## Requirements

### Requirement: ELIG-01

Site eligibility SHALL apply Supporting System range, Capital protection, carrier restrictions and the activity-specific vulnerability rules.

#### Scenario: Acquisition in a Contested System relies on a rival Vulnerability

- **WHEN** acquisition in a Contested System relies on a rival Vulnerability
- **THEN** the candidate uses the relevant Undermining origin rule and carries low confidence.

[Evidence](../../../packages/domain/src/site-eligibility.test.ts)

### Requirement: ELIG-02

Route eligibility SHALL apply the origin and destination rules for the Activity and Operation.

#### Scenario: A proposed Trade Route earns less than 40% profit

- **WHEN** a proposed Trade Route earns less than 40% profit
- **THEN** the domain rejects it. Domain eligibility alone does not establish station-level Power Contact or pad availability.

[Evidence](../../../packages/domain/src/rank-route-opportunities.test.ts)
