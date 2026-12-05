# Freshness

## Purpose

Specify how Punya ages its observations and identifies the active Powerplay Cycle.

## Requirements

### Requirement: FRESH-01

The listener SHALL record observed Cycle starts on a qualifying reset and maintain the last EDDN message time.

#### Scenario: Per-Cycle totals fall after the scheduled Thursday tick

- **WHEN** per-Cycle totals fall after the scheduled Thursday tick
- **THEN** the observed reset can represent a delayed Cycle start. The current Site response omits that observed start.

[Evidence](../../../packages/listener/src/eddn/ingest.test.ts)

### Requirement: FRESH-02

Site candidates SHALL satisfy maxAge for all contributing observations, including Supporting System and Stronghold Carrier inputs where relevant.

#### Scenario: Any required input exceeds the default seven days or a supplied limit

- **WHEN** any required input exceeds the default seven days or a supplied limit
- **THEN** the candidate is excluded. A valid landing-pad filter does not restrict Sites that require no docking.

[Evidence](../../../packages/api/src/site-opportunities.test.ts)
