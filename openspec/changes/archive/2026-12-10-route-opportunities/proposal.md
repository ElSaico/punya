## Why

Commanders hauling Power Commodities, trading or mining need Routes: an origin and a destination that together earn Merits for their Pledged Power. The domain already judges and ranks Route candidates (ELIG-02, RANK-01), but no endpoint finds them in the stored game data. This change adds that endpoint, as v1 ticket 09 planned.

## What Changes

- `GET /activities/{power-commodities,trade,mining}/opportunities` returns Route candidates. It uses the same query parameters, errors and caching as the Site endpoint (SITE-01).
- Both ends lie within `maxDistance` of the Reference System. The domain's `routeEligibility` decides whether a pairing earns Merits, including the origin rule for each Operation and the 40% Trade profit floor.
- Each Activity pairs its own kind of ends:
  - **Power Commodities:** a station with a Power Contact to a station with a Power Contact.
  - **Trade:** a market that sells a commodity to a market that buys it.
  - **Mining:** a ring hotspot to a market that buys the hotspot's commodity.
- `pad` excludes stations that cannot take the ship, including stations whose pad size is unknown.
- Each destination keeps at most three origins, the best by the Activity's measure. A response holds at most 500 candidates, nearest destination first.
- Every contributing input must be observed within `maxAge`. Each candidate returns when each input was observed.

### Success condition

A PostGIS integration suite shows that each of the three Route Activities returns the eligible pairings, with both distances and every input's observation time. It also shows that the suite excludes the out-of-range, ineligible, unlandable, stale and over-cap pairings named in the scenarios.

Affected requirements: V1-09-01 to V1-09-08, all new in `route-opportunities`. The imported V1-09-05 was a test instruction ("verify against PostGIS"). It now states the freshness rule, and the PostGIS verification became the task checks.

### Decisions confirmed by the developer on 10 December 2026

- **Origin cap measure:**
  - Trade: profit per ton.
  - Mining: the sale price per ton of the hotspot's commodity.
  - Power Commodities: the shortest origin-to-destination distance.
  - Ties go to the shorter origin-to-destination distance.
- **Mining origins:** only rings with a hotspot. Rings without one are out of scope.
- **Unknown pad size:** excluded when `pad` is given.
- **Limit and order:** at most 500 candidates, ordered by destination distance from the Reference System, then by the cap measure.

### Assumptions and alternative readings

- **Fleet carriers:** fleet carriers and Stronghold Carriers are never Route ends. Carriers move and set their own markets, and the domain already warns against storing Trade goods on one. Rejecting this assumption would add carrier stations as ends.
- **One Trade commodity per pair:** each Trade pairing returns only the commodity with the greatest profit per ton that has stock at the origin and demand at the destination. The alternative would return one candidate per commodity, which floods the results.
- **Mining sale price:** Mining uses the destination's sale price as `creditsPerTon`, which is what the domain's Mining estimate expects.
- **Power Commodity name:** the domain notes already name the commodity, so the API does not return it.

### Open questions

- **Spansh hotspot symbols:** do hotspot symbols imported from Spansh match market symbols the way the EDDN ones do? Task T-03 checks this. If they don't match, Mining pairs only EDDN-observed hotspots until a mapping is specified.
- **No `maxDistance` ceiling:** the endpoint has no upper bound on `maxDistance`, like the Site endpoint. See the residual risk in `design.md`.

## Capabilities

### New Capabilities

- `route-opportunities`: finding Route candidates for the Route Activities in the stored game data.

## Impact

`packages/db` gains Route queries, and `packages/api` gains the Route branch of the opportunities endpoint. There is no schema change and no listener change.

Source [ticket 09](../../../../.scratch/v1/issues/09-route-opportunities-api.md). Original status `ready-for-agent`. Original dependencies 07, 02, both resolved. Stories 18, 21, 23, 28, 29, 32, 34.

## Approval · 10 December 2026

The developer approved requirements V1-09-01 to V1-09-08, the design and tasks T-01 to T-04 in the working conversation, after reviewing revision `97a6981`. The approval accepts the residual risk in the design's Security section, that `maxDistance` has no ceiling, and covers the assumptions listed above.
