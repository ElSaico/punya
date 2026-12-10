## Context

The Site endpoint ([site-opportunities.ts](../../../../packages/api/src/site-opportunities.ts), [sites.ts](../../../../packages/db/src/sites.ts)) is the pattern to follow:

- the database returns rows within range that were observed since `maxAge`, a page at a time;
- the API builds a `PowerplaySystem` for each row and asks the domain whether it is eligible;
- the API keeps candidates up to the limit.

The domain's `routeEligibility` and `RouteOpportunityCandidate` already define what a Route needs.

## Decisions

### Destination-first paging

`routesWithin` in `packages/db` pages destinations nearest first, like `sitesWithin`. For each destination it uses a `LATERAL` subquery to return the origins that satisfy the rule shape the SQL can express, ordered by the cap measure and limited to three:

- both ends within `maxDistance`;
- the same system for Mining Reinforcement and Undermining;
- a Fortified or Stronghold origin within 30 ly for Acquisition;
- a Stronghold of the Pledged Power for Power Commodities Reinforcement and Undermining.

The API then asks `routeEligibility` about each pairing and drops any it rejects. **Alternative:** gather every pairing in SQL and rank them in TypeScript. That reads far more rows for Trade Reinforcement, where any market in range is an origin.

**Consequence:** the domain remains the authority on eligibility. If it rejects an origin the SQL kept, that destination returns fewer than three origins. The SQL prefilter mirrors the origin rules, so that only happens when the whole destination is ineligible, in which case nothing is lost. A test pins this.

### One query per Activity, one shared page loop

Each Activity's origin and destination differ, so `routesWithin` takes the Activity and builds its own join:

- **Power Commodities:** station to station, both with the `powerplay` service.
- **Trade:** `market_commodities` at the origin with `stock > 0`, and at the destination with `demand > 0`. The commodity with the greatest `sellPrice - buyPrice` per pair is chosen with `DISTINCT ON`.
- **Mining:** a `hotspots` ring to a station whose `market_commodities` has `demand > 0` for the same symbol.

Paging, the 500-candidate limit, the observed-time inputs and the `PowerplaySystem` construction are shared. Supporting System and Stronghold Carrier inputs are built the same way as for Sites.

### Interface

`/activities/:activity/opportunities` dispatches on whether the Activity is a Site Activity or a Route Activity. Validation of `power`, `ref`, `maxDistance`, `maxAge` and `pad` moves to one shared function, so both branches reject bad input identically. The response stays `{ referenceSystem, candidates }`.

A Route candidate is the domain's `RouteOpportunityCandidate` plus the following, added the way `SiteCandidate` adds `kind`:

- `origin.kind`: `station` or `ring`;
- `commodity`: Trade and Mining only.

The change is additive: existing Site responses do not change.

### Observed-time keys

| Key                 | Applies to                     | Source                                            |
| ------------------- | ------------------------------ | ------------------------------------------------- |
| `originSystem`      | all                            | the origin's system                               |
| `destinationSystem` | all                            | the destination's system                          |
| `origin`            | all                            | the origin station or ring                        |
| `destination`       | all                            | the destination station                           |
| `originMarket`      | Trade                          | the origin's market snapshot                      |
| `destinationMarket` | Trade, Mining                  | the destination's market snapshot                 |
| `hotspot`           | Mining                         | the ring's hotspot                                |
| `supportingSystem`  | where Acquisition rests on one | the newest Supporting System of the Pledged Power |
| `strongholdCarrier` | where it decides Undermining   | the carrier observation                           |

## Security

The change adds a public, unauthenticated read endpoint on the existing API, behind the existing Cloudflare cache. It adds no new component, credential or outbound path.

- **What is protected:** the availability of the API and its database. No personal data is involved.
- **What can reach each new component:** anyone, through Cloudflare, as for the Site endpoint.
- **Each hop:** unchanged from the existing API deployment.
- **Pinned defaults, observed on —:** no new pinned component.
- **Residual risks, accepted by the developer on 10 December 2026:** Route queries join two ends, so they cost more than Site queries. Like the Site endpoint, `maxDistance` has no upper bound, so a very large radius makes a slow query.
  - What limits it: paging, the three-origin `LATERAL` limit, the 500-candidate limit and Cloudflare's 2-minute cache of identical queries.
  - Not limited: distinct uncached queries.
  - Options if the risk is not accepted: a `maxDistance` ceiling or a statement timeout, each a separate decision.

## Prerequisites

The hold is lifted, and dependencies 07 and 02 are resolved.

Source [ticket 09](../../../../.scratch/v1/issues/09-route-opportunities-api.md).
