# Powerplay Rules

## Purpose

Capture the adopted powerplay rules contract for Punya.

## Requirements

### Requirement: PP-01

The domain SHALL resolve Operation from the system and Pledged Power and identify which Operations a v1 Activity serves.

#### Scenario: A commander changes their Pledged Power

- **WHEN** a commander changes their Pledged Power
- **THEN** the available Operations follow that Power and the system state.

[Evidence](../../../packages/domain/src/operation.test.ts)
