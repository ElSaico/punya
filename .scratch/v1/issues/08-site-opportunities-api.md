# Opportunity endpoints for Site Activities

Status: resolved
Blocked by: 07, 02

`GET /activities/{bounty-hunting,holoscreen-hacking,megaship-scanning}/opportunities` with the query parameters `ref`, `maxDistance`, `maxAge`, `power` and `pad`. Return raw candidates that pass the eligibility rules (including Contested flags and conflict progress), with their distance computed in the database and the `observedAt` of each input. Cap the results at about 500, keeping the nearest. Integration-test against PostGIS.

## Comments

**2026-12-01, note from 04.** Rows in `signals` are never deleted, so megaships that have moved on and expired conflict zones stay in the table. Filter them out by `observedAt` or `maxAge`, or prune them in the listener.

**2026-12-02, implemented.**
- **Response:** `{ referenceSystem, candidates }`. Each candidate is a domain `SiteOpportunityCandidate` plus `kind` (`megaship`, `resource-extraction-site`, `conflict-zone` or `station`), nearest first. `ref` is resolved like `/systems/{name}` (404 unknown, 502 sources unreachable). `maxAge` is in days and defaults to 7; `maxDistance` is in ly and required.
- **Data Age inputs:** `system`, `signal` or `station`, `supportingSystem` (Acquisition: the newest Supporting System of the Pledged Power) and `strongholdCarrier` (only where a carrier would block the Activity). Every input must be within `maxAge`; Supporting Systems older than it don't count. That also drops megaships that have moved on.
- **Holoscreen Hacking:** orbital ports (Coriolis, Orbis, Ocellus/Bernal, Dodec, AsteroidBase, Outpost). Outposts are assumed to have holoscreens.
- **`pad`:** validated but filters nothing, as no Site needs docking.
- **Cap:** eligibility runs in the API (domain `siteEligibility`), paging the database nearest first by keyset until 500 are found.
- **Not done:** the observed Cycle start isn't returned; the activity page will need it for the domain's `cycleStart`.
