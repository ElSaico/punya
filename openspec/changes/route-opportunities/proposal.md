## Why

Opportunity endpoints for Route Activities remains pending under the project development hold.

## What Changes

`GET /activities/{power-commodities,trade,mining}/opportunities`. The pairing rules:

- both endpoints lie within `maxDistance` of the Reference System;
- for Acquisition, the origin is a Supporting System of the destination;
- for Reinforcement and Undermining Mining, origin and destination are the same system;
- Trade only qualifies at a profit of 40% or more;
- at most 3 origins per destination, the best by margin.

Return both distances and the `observedAt` of each input. Integration-test against PostGIS.

## Capabilities

### New Capabilities

- `route-opportunities` covers the proposed work from v1 ticket 09.

## Impact

Source [ticket 09](../../../.scratch/v1/issues/09-route-opportunities-api.md). Original status `ready-for-agent`. Original dependencies 07, 02.
