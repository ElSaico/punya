# Data Ingestion

## Purpose

Capture the adopted data ingestion contract for Punya.

## Requirements

### Requirement: ING-01

The listener SHALL stream populated-system records from the Spansh dump and upsert newer observations.

#### Scenario: A reconciliation sees an older observation

- **WHEN** a reconciliation sees an older observation
- **THEN** the newer stored record survives. Reconciliation can leave obsolete station rows until later evidence arrives.

[Evidence](../../../packages/listener/src/spansh/import.test.ts)

### Requirement: ING-02

Stronghold Carrier presence SHALL use localized name evidence from FSS or docking, qualified arrival-list absence or a non-Stronghold state, and newer-only timestamps with presence winning ties.

#### Scenario: An arrival batch contains the nav beacon and a permanent station but omits the carrier

- **WHEN** an arrival batch contains the nav beacon and a permanent station but omits the carrier
- **THEN** absence may be inferred. A missing fragment of a split list can produce false absence until a later visit. Spansh does not establish presence.

[Evidence](../../../packages/listener/src/eddn/ingest.test.ts)
