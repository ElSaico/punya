## 1. Route endpoint

Source [ticket 09](../../../../.scratch/v1/issues/09-route-opportunities-api.md). Original status `ready-for-agent`. Original dependencies 07, 02. Both are resolved. Owner: agent. Claim: none.

Every check runs in the PostGIS integration suite (`packages/api`, which needs a container runtime) on the task's candidate commit.

- [x] 1.1 T-01 Trade Routes end to end, with the shared machinery. Owner: agent. Blockers: none.
  - **Scope:**
    - shared query validation;
    - `routesWithin` paging;
    - Trade pairing (best commodity per pair, the 40% floor via `routeEligibility`);
    - fleet carriers and Stronghold Carriers excluded;
    - the `pad` filter, unknown pad excluded;
    - the three-origin cap, the 500 limit and destination ordering;
    - freshness and the observed-time keys.
  - **Check:** integration tests for every scenario of V1-09-01, V1-09-02, V1-09-04 to V1-09-08 using Trade data, the V1-09-03 Trade-threshold scenario, and a test that the cap counts only eligible origins. The Site endpoint's existing tests still pass.
- [x] 1.2 T-02 Power Commodities Routes. Owner: agent. Blockers: T-01.
  - **Scope:**
    - station-to-station pairs where both stations have a Power Contact;
    - the origin rules for each Operation;
    - the cap by shortest origin-to-destination distance.
  - **Check:** integration tests for the V1-09-03 Power Contact scenario, the V1-09-02 Acquisition scenario, and a Reinforcement pairing from a friendly Stronghold, using Power Commodities data.
- [x] 1.3 T-03 Mining Routes. Owner: agent. Blockers: T-01.
  - **Scope:**
    - pairs from a hotspot ring to a market with demand;
    - the same system for Reinforcement and Undermining;
    - the cap by sale price.
  - **Check:**
    - integration tests for the V1-09-03 Mining scenario and the `hotspot` and `destinationMarket` keys;
    - a recorded check of whether Spansh-imported hotspot symbols match market symbols, with its result.
- [x] 1.4 T-04 Candidate evidence. Owner: agent. Blockers: T-01, T-02, T-03.
  - **Check:** every gate in `openspec/casd.toml` run on the candidate commit, with each result recorded here.

## Evidence

- T-01, 10 December 2026: every gate in `openspec/casd.toml` ran on `a978097`: frozen install, lint, typecheck, `pnpm test` and `openspec validate --all --strict` (Linux, Node 26.13.0, pnpm 12.23.0, Docker 29.10.1 running `postgis/postgis:18-3.6`). Result: passed.
  - **Tests:** `packages/api/src/route-opportunities.test.ts` has 20 PostGIS integration tests covering every T-01 scenario. The api suite has 57 tests, including the unchanged Site tests; domain 175, listener 49, db 2, web 1.
  - **Mutation checks:** these were run by hand on the uncommitted code, which `a978097` committed unchanged. Each of three mutations of the query failed its own test, so those tests are not vacuous:
    - letting fleet carriers be ends;
    - dropping the Supporting System prefilter, which also showed the cap counts only eligible origins;
    - letting unknown pads through.
  - **Limits:**
    - Only Trade is served. Power Commodities and Mining answer 404 until T-02 and T-03.
    - Validation stays in the endpoint handler that both branches share, rather than in a separate function as `design.md` describes. The behavior is identical.
    - Ties in the per-commodity choice go to the commodity name, which the spec does not order.
    - The query's performance on a production-sized database is not measured.
- T-02, 10 December 2026: every gate in `openspec/casd.toml` ran on `eb50241` (same environment as T-01). Result: passed.
  - **Tests:** 6 new Power Commodities integration tests: the Acquisition Supporting System scenario with its keys, Reinforcement and Undermining from friendly Strongholds, the same-Stronghold exclusion, the Power Contact scenario, and the Stronghold Carrier input. The api suite has 63 tests, and the Trade tests still pass on the shared paging query.
  - **Mutation checks:**
    - Dropping the origin's Power Contact requirement failed 3 tests.
    - Dropping the SQL same-system condition at first failed nothing, because the domain rejects such pairings anyway. The same-Stronghold test now gives a destination three nearer same-system contacts, and fails under that mutation.
  - **Limit:** Mining still answers 404 until T-03.
- T-03, 10 December 2026: every gate in `openspec/casd.toml` ran on `429f946` (same environment). Result: passed.
  - **Tests:** 4 new Mining integration tests:
    - Reinforcement from a same-system ring sold as the best-paid commodity, with the `hotspot` and `destinationMarket` keys;
    - Undermining from a same-system ring;
    - Acquisition from a Supporting System's ring;
    - the Contested System fallback, which applies for Zemina Torval and not for Yuri Grom.

    The api suite has 67 tests.

  - **Mutation checks:**
    - Dropping the contested fallback failed its test.
    - Allowing other-system rings for Reinforcement failed once three better-paid rings in a neighbouring system were added. The domain rejects such rings anyway, so only cap pressure shows the SQL condition.
  - **Open question answered:** Spansh hotspot symbols match market symbols.
    - Ticket 05 recorded, against Spansh's daily dump, that ring hotspots are keyed by journal symbol (`LowTemperatureDiamond`, `Opal`).
    - Spansh market lines carry the journal symbol in `symbol`.
    - The listener lowercases both (`packages/listener/src/spansh/parse.ts`).
    - The recorded excerpt (`galaxy-excerpt.json`) holds only single-word hotspot keys, which cannot tell a symbol from a display name.
    - A current dump was not downloaded to re-check this.
  - **Limit:** rings without a hotspot are out of scope, as approved.
- T-04, 10 December 2026: every gate in `openspec/casd.toml` ran on `eac7e95` (same environment). Result: failed. `pnpm lint` failed because Prettier rejected the formatting of the T-03 evidence in this file. Frozen install, typecheck, `pnpm test` (api 67, domain 175, listener 49, db 2, web 1) and `openspec validate --all --strict` passed.
- T-04, 10 December 2026: every gate in `openspec/casd.toml` ran again on `d572e56`, which only reformats this file (same environment). Result: passed, with the same test counts. `d572e56` is the candidate revision for acceptance. This entry is a documentation-only commit after it.

## Acceptance

- Accepted, 10 December 2026: in the working conversation, the developer accepted route-opportunities at `d572e56`. They saw:
  - the success condition and the T-01 to T-04 evidence;
  - the failed lint gate on `eac7e95` and the pass on `d572e56`;
  - the design deviation on where validation lives;
  - the Spansh symbol finding and its limit (no current dump re-checked);
  - the unmeasured query performance under the accepted `maxDistance` risk;
  - the expected `verify.py` failure.

  No step was moved elsewhere.

- Inputs confirmed, 10 December 2026: in the working conversation, the developer confirmed the reviewed inputs as of `1aa8720`. Since the approved revision `97a6981`, that commit changed only the approval record in `proposal.md` and marked the residual risk accepted in `design.md`. The archive runs with `--reviewed 1aa8720`. Recording an approval in `proposal.md`, as `casd-specify` directs, makes the archive helper see a changed input; this is noted as a kit gap in the adoption handoff.
- Archive accepted, 10 December 2026: in the working conversation, the developer reviewed the uncommitted archive result and accepted it, committed as `bb7a48a`. They saw the new baseline, the moved change, the repaired links and the Prettier re-alignment of `openspec/adoption/stories.md`.

## Story coverage

Original story IDs: 18, 21, 23, 28, 29, 32, 34. [Story wording and remaining scope](../../../adoption/stories.md). This change covers the API part of each story. The presentation parts belong to activity-search-interface (ticket 12).
