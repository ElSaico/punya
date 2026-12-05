# Reference System

## Purpose

Capture the adopted reference system contract for Punya.

## Requirements

### Requirement: REF-01

Autocomplete SHALL suggest stored systems by case-insensitive prefix.

#### Scenario: A query contains SQL wildcard characters

- **WHEN** a query contains SQL wildcard characters
- **THEN** autocomplete treats those characters literally.

[Evidence](../../../packages/api/src/app.test.ts)

### Requirement: REF-02

Exact-name resolution SHALL use stored coordinates first, then external resolution with cached outcomes.

#### Scenario: Neither EDSM nor Spansh knows a name

- **WHEN** neither EDSM nor Spansh knows a name
- **THEN** the API reports an unknown system and remembers the negative result for a day. An upstream failure can yield an uncached 502.

[Evidence](../../../packages/api/src/app.test.ts)

### Requirement: REF-03

Health SHALL expose time since the latest observed EDDN message with caching disabled.

#### Scenario: No message has arrived

- **WHEN** no message has arrived
- **THEN** the endpoint reports that state without implying successful ingestion.

[Evidence](../../../packages/api/src/app.test.ts)
