## Why

Home page: Commander panel, tile board, header strip remains pending under the project development hold.

## What Changes

The Commander panel stores everything in `localStorage`: Pledged Power, Reference System (autocomplete from the API), rank, and several Ship Profiles (pad size, cargo, jump range) with one active, plus JSON import and export. The tile board has one tile per v1 Activity, showing its Operations for the Pledged Power. The header strip on every page shows Power, Reference System, active Ship Profile and the Cycle countdown. Unpledged commanders can only use the home page.

## Capabilities

### New Capabilities

- `commander-setup` covers the proposed work from v1 ticket 11.

## Impact

Source [ticket 11](../../../.scratch/v1/issues/11-home-page.md). Original status `ready-for-agent`. Original dependencies 10, 02.
