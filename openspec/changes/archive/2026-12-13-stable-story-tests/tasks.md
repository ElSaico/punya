## 1. Stable story tests

Owner: agent, with the developer owning T-01. Claim: none. The db worker's SIGSEGV seen in T-02 belongs to a separate change.

Series run the full `pnpm test` from the project root on the developer's machine, keeping every run's log, with the developer's Storybook dev server stopped.

- [x] 1.1 T-01 Stop the Storybook dev server. Owner: developer. Blockers: none.
  - **Scope:** stop the `pnpm --filter @punya/web storybook` server on port 6006 for the length of the experiments, and say when it is down.
  - **Check:** nothing listens on 6006.
- [x] 1.2 T-02 Baseline without Storybook, and diagnosis. Owner: agent. Blockers: T-01.
  - **Scope:**
    - run 20 full `pnpm test` runs on the approved commit without the Storybook server, to see whether it plays a part;
    - capture the browser console, failed requests and server timing during failed runs, as `design.md` describes;
    - write up the cause, citing the logs.
  - **Check:** the evidence names the failing request or step and why it fails, and says whether the Storybook server or load plays a part.
  - **If the cause cannot be found:** record what was ruled out, and take the change back to the developer.
- [x] 1.3 T-03 Fix the cause. Owner: agent. Blockers: T-02.
  - **Scope:** the root `test` script runs the browser suite after the other packages' suites, as `design.md` describes.
  - **Check:**
    - a deliberately failing test in one of the other packages, and then one in a web story, each make `pnpm test` exit with a failure, while every suite still runs; both are then removed;
    - 40 consecutive full `pnpm test` runs on the fix commit have no story-frame start-up failure, with every log kept. Before the fix, 4 of 20 runs had one. Other failures are recorded without resetting the count;
    - every gate in `openspec/casd.toml` passes on that commit.

## Approvals

Approvals up to `0c0fe8e` are recorded in `proposal.md`, as reviewed at that revision. From kit 0.4.2 on, they are recorded here.

- 12 December 2026, after T-02: the developer re-approved the revised OPS-02, design and T-03 in the working conversation, after reviewing revision `0c0fe8e`. The browser suite runs after the other packages' suites, and the db worker's SIGSEGV moves to a separate change. This record was first written in `proposal.md` (`d7b6111`) and moved here with the kit 0.4.3 update.
- 13 December 2026, at acceptance: the developer approved the design as it stands at `bf7005c`, including the `--no-sort` sentence added during T-03, in the working conversation. Their reason: the fix is an improvement.

## Evidence

- T-01, 12 December 2026: the developer stopped their Storybook dev server and said so in the working conversation. `ss -ltn` showed nothing listening on 6006. Result: passed.
- T-02, 12 December 2026, on `1625042` (developer's machine: Linux 7.3.7 CachyOS, Node 26, Docker running, Storybook server stopped). The logs were kept in the session scratchpad, which was lost when a system error made the disk read-only, so only the findings below remain.
  - **Baseline without Storybook:** 20 full `pnpm test` runs. Result: failed, 16 passed and 4 failed.
    - Runs 3, 9 and 16: story frames could not fetch Storybook's `setup-file-with-project-annotations.js`.
    - Run 6: a different failure. The `db` package's Vitest worker exited with SIGSEGV in `systems-within.test.ts`.
    - **Conclusion:** the Storybook dev server plays no part.
  - **Server-side capture:** a temporary Vite plugin logged every request, watcher event and reload. Result: in a failing run, every request was answered 200 or 304. Nothing was aborted, and the server logged no watcher event and no reload. Every dependency of the setup module was requested.
  - **Browser-side capture:** Chromium's network log (`--log-net-log`), with a passing run kept for comparison.
    - In the failing run, 17 module requests to `localhost:23315` ended with `ERR_NETWORK_CHANGED`, at the same millisecond as a `NETWORK_IP_ADDRESSES_CHANGED` event.
    - The passing run has no `ERR_NETWORK_CHANGED`.
    - Both runs show address-change events every few seconds while the suites run.
  - **What changes the addresses:** db, api and listener start throwaway PostGIS containers through `packages/db/src/testing.ts`, in parallel with the web suite. `ip monitor` shows each container start or stop adding or removing a `veth` interface and switching `docker0` up or down.
  - **The cause:** Chromium aborts every in-flight request, including those to localhost, when the host's network configuration changes. When a frame's start-up modules are in flight at that moment, the frame either fails to import its setup file, never becomes ready, or runs without `locators.js`, depending on which request was lost.
  - **Why web-only runs pass:** they start no containers.
  - **Reproduction:** web-only runs alongside a loop of container starts passed 5 of 5. The frames' start-up lasts about a second, so a single loop rarely hits it. The causal link rests on the network log.
  - **The pinned Chromium build** (headless shell 1255) shows no switch that turns off its reaction to network changes.
  - Result: passed. The cause is identified, and the fix needs a decision by the developer.
- T-03, 12 December 2026, on `17e2bcd` (same environment as T-02):
  - **Deliberate failures:** each made `pnpm test` exit with 1, while every suite ran. A failing domain test ran db, api, listener and web too, once `--no-sort` was added. A failing web story ran every other package first. Result: passed.
  - **The first 40-run series** finished, but a system error made the disk read-only before its results were written, and the scratchpad holding them was lost. Result: untested. The series is run again.
- T-03, 13 December 2026: the 40-run series ran again on `7663ccd`, whose code matches the fix commit `17e2bcd`, in the same environment as T-02. The developer kept other disk-heavy work off the machine, and the series stopped itself if free space fell below 8 GB. Free space never fell below 25 GB, and Docker volumes held steady at 7 to 8 from run 2 on, so the suites leak none.
  - **Story frames:** one start-up failure, in run 15. Tile's frame never became ready after a pre-bundled Storybook dependency (`deps/plugins.BPruPOR8-BLQR9Knw.js`) failed to parse at its first character. The cached file was intact afterwards and had not been rewritten. Result: failed.
  - **Other failures,** recorded without resetting the count, as approved:
    - a Vitest worker exited with SIGSEGV in runs 3, 18 and 31 (api: `app.test.ts`, `site-opportunities.test.ts`, `server.test.ts`) and in runs 37 and 39 (listener: `eddn/ingest.test.ts`);
    - testcontainers errors: in run 19 a container stopped mid-test (HTTP 409), and in runs 22 and 26 a container's health check reported "unhealthy".
  - The other 31 runs passed.
- **Waiver,** 13 December 2026: the developer (Bruno Marques) waived run 15's frame failure for this series in the working conversation.
  - **Reason:** it happened while the developer was purging Docker artifacts from another project on the same machine, outside the test suite.
  - **Scope:** run 15 is excluded from the count, and one extra run is added.
  - **The failed result stays recorded above.**
- T-03, 13 December 2026: the extra run, run 41, ran on `fe97c0a`. Its code matches `7663ccd`, and only files under `openspec/` differ. Result: passed.
  - **The count:** with run 15 waived, 40 runs had no story-frame start-up failure: runs 1 to 14 and 16 to 41. Before the fix, 4 of 20 runs had one. Result: passed under the waiver.
- T-03, 13 December 2026: every gate in `openspec/casd.toml` ran on `fe97c0a` (same environment).
  - **Passed:** install, lint, typecheck and `openspec validate --all --strict` (16 items).
  - **`pnpm test` failed in the container suites:**
    - domain 175, db 2 and web 35 passed, with no frame failure;
    - api: `app.test.ts` failed when its PostGIS container stopped mid-test (HTTP 409), and 53 tests passed with 14 skipped;
    - listener: `eddn/ingest.test.ts` failed when a container's health check reported "unhealthy", and 35 tests passed with 14 skipped.
  - Result: failed. These are the container-suite failures the developer moved to a separate change, but they leave T-03's gate check unmet until the developer decides.
- **Waiver,** 13 December 2026: the developer (Bruno Marques) waived the container-suite failures in the working conversation.
  - **What it covers:** SIGSEGV in api or listener workers, and PostGIS containers that stop mid-test or report "unhealthy". That includes the failed `pnpm test` gate on `fe97c0a`.
  - **Scope:** this change's acceptance only.
  - **Reason:** the developer attributes them to I/O interference on the machine.
  - **The failed results stay recorded above.** The container suites' reliability belongs to a separate change.
- Accepted, 13 December 2026: the developer accepted stable-story-tests at `bf7005c` in the working conversation. They had seen:
  - the 40 runs without a story-frame start-up failure, with run 15 waived;
  - the deliberate-failure checks;
  - the gate results;
  - the container-suite failures.

  **Conditions:** the two waivers above.

## Later findings

Added 13 December 2026, at the developer's request. The records above are unchanged.

- **The confirmed cause:** a faulty memory module on the developer's machine. memtest86+ found the same bit failing at the same address, with XMP off.
  - **What it explains:** the kernel log showed segfaults at addresses with a single wrong high bit, in Postgres, `pg_isready` and other programs. Btrfs found checksum errors on data written while the module was faulty.
  - **The waived failures:** the container-suite failures, which were waived as I/O interference, came from it. The workers' SIGSEGV crashes and the PostGIS containers that stopped or reported "unhealthy" match the crashes in the kernel log. Run 15's frame failure, a cached module that failed to parse at its first character although the file on disk was intact, also fits memory corruption better than the Docker purge it was attributed to.
- **After the fix:** with the bad page reserved through `memmap=4K$0x19d834000`, and node_modules, the caches, Chromium and the PostGIS image refreshed, 20 full `pnpm test` runs passed on `8f3600b`. They had no worker crashes, no container failures and no story-frame failures.
- **What stands:** this change's fix rests on Chromium's network log, which shows requests cancelled by `ERR_NETWORK_CHANGED` at the moment of a network change, so it stands independently.

## Story coverage

None: this change fixes the test tooling, from the evidence in the [archived design-system tasks](../2026-12-12-design-system/tasks.md).
