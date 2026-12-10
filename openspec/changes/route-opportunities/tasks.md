## 1. Route endpoint

Source [ticket 09](../../../.scratch/v1/issues/09-route-opportunities-api.md). Original status `ready-for-agent`. Original dependencies 07, 02. Both are resolved. Owner: agent. Claim: none.

Every check runs in the PostGIS integration suite (`packages/api`, which needs a container runtime) on the task's candidate commit.

- [ ] 1.1 T-01 Trade Routes end to end, with the shared machinery. Owner: agent. Blockers: none.
  - **Scope:**
    - shared query validation;
    - `routesWithin` paging;
    - Trade pairing (best commodity per pair, the 40% floor via `routeEligibility`);
    - fleet carriers and Stronghold Carriers excluded;
    - the `pad` filter, unknown pad excluded;
    - the three-origin cap, the 500 limit and destination ordering;
    - freshness and the observed-time keys.
  - **Check:** integration tests for every scenario of V1-09-01, V1-09-02, V1-09-04 to V1-09-08 using Trade data, the V1-09-03 Trade-threshold scenario, and a test that the cap counts only eligible origins. The Site endpoint's existing tests still pass.
- [ ] 1.2 T-02 Power Commodities Routes. Owner: agent. Blockers: T-01.
  - **Scope:**
    - station-to-station pairs where both stations have a Power Contact;
    - the origin rules for each Operation;
    - the cap by shortest origin-to-destination distance.
  - **Check:** integration tests for the V1-09-03 Power Contact scenario, the V1-09-02 Acquisition scenario, and a Reinforcement pairing from a friendly Stronghold, using Power Commodities data.
- [ ] 1.3 T-03 Mining Routes. Owner: agent. Blockers: T-01.
  - **Scope:**
    - pairs from a hotspot ring to a market with demand;
    - the same system for Reinforcement and Undermining;
    - the cap by sale price.
  - **Check:**
    - integration tests for the V1-09-03 Mining scenario and the `hotspot` and `destinationMarket` keys;
    - a recorded check of whether Spansh-imported hotspot symbols match market symbols, with its result.
- [ ] 1.4 T-04 Candidate evidence. Owner: agent. Blockers: T-01, T-02, T-03.
  - **Check:** every gate in `openspec/casd.toml` run on the candidate commit, with each result recorded here.

## Story coverage

Original story IDs: 18, 21, 23, 28, 29, 32, 34. [Story wording and remaining scope](../../adoption/stories.md). This change covers the API part of each story. The presentation parts belong to activity-search-interface (ticket 12).
