## Why

Activity page remains pending under the project development hold.

## What Changes

`/activities/[activity]` has:

- filters (Operation, max distance, max Data Age defaulting to 7 days, pad size, quantity) and the Pledged Power, all in the query string, with the URL winning over saved preferences;
- a calculator panel prefilled from the active Ship Profile;
- a table of Opportunities with Merit Rate, Merit Projection, distance and estimated jumps, Operation, Contested flag and Data Age (the oldest input wins, with "previous Cycle" marking);
- sorting by Projection, otherwise by Rate.

Add Playwright end-to-end tests for a Site Activity and a Route Activity.

## Capabilities

### New Capabilities

- `activity-search-interface` covers the proposed work from v1 ticket 12.

## Impact

Source [ticket 12](../../../.scratch/v1/issues/12-activity-page.md). Original status `ready-for-agent`. Original dependencies 11, 03, 08, 09.
