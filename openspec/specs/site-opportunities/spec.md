# Site Opportunities

## Purpose

Capture the adopted site opportunities contract for Punya.

## Requirements

### Requirement: SITE-01

The API SHALL return the resolved Reference System and up to 500 nearest eligible candidates for Bounty Hunting, Holoscreen Hacking and Megaship Scanning.

#### Scenario: The query supplies a Power, reference and distance limit

- **WHEN** the query supplies a Power, reference and distance limit
- **THEN** candidate observations include their applicable freshness inputs, distance and eligibility data. Ranking and commander presentation are separate consumers.

[Evidence](../../../packages/api/src/site-opportunities.test.ts)
