## Context

`packages/web` runs two Vitest projects. `server` runs in Node. `storybook` runs every story's `play` function in headless Chromium through `@vitest/browser-playwright`. Each story file gets its own tester frame, served by Vitest's Vite dev server on port 23315. The pinned versions are Vitest 5.1.2, Vite 8.4.0, Playwright 1.65.2 and Storybook 10.6.9.

The root `pnpm test` runs `pnpm -r --no-bail test`, so the packages' suites run in parallel. Under it, about 1 run in 4 has a frame that fails to start up. The [design-system evidence](../archive/2026-12-12-design-system/tasks.md) records three forms of the failure:

- the frame is not ready within 60 seconds;
- Chromium reports `Failed to fetch dynamically imported module` for Storybook's `setup-file-with-project-annotations.js`;
- the stories run without the Playwright provider's `locators.js`, which Vitest injects as a separate `<script type="module">`. Every `userEvent` call on an element then throws `elementLocator is not supported`.

All three point to start-up modules that fail to load, or never arrive, in the frame. Vite's dependency optimiser is quiet during the failures, and no other process holds the test port.

## Decisions

### Diagnose before changing anything

The cause is unknown, so the first task gathers evidence from failed runs:

- **Browser side:** the frame's console messages, and each failed request with its URL, status and failure reason. Playwright reports these through `page.on('console')`, `page.on('requestfailed')` and `page.on('response')`.
- **Server side:** what Vite answered and when, with `DEBUG=vite:*` narrowed to transform and request timing.

The capture is temporary and stays out of the committed configuration, unless the fix needs part of it.

**Alternative:** try likely fixes one by one, such as pre-bundling dependencies, raising timeouts or warming the module graph. Each try costs a 40-run series of about 65 minutes, and a clean series would not say why.

### Run the browser suite apart from the container suites

T-02 found the cause, and the developer chose this fix on 12 December 2026.

- **The cause:** the db, api and listener suites start PostGIS containers. Each start or stop changes the host's network interfaces. Chromium then cancels every request still in progress, including requests to localhost, with `ERR_NETWORK_CHANGED`. Story frames whose start-up modules are in flight at that moment fail.
- **The fix:** the root `test` script runs in two steps.
  1. Every package except `@punya/web` runs in parallel with `pnpm -r --no-bail --no-sort --filter '!@punya/web' test`. `--no-sort` is needed because, without it, pnpm skips the suites of a failed package's dependents: a failing domain test stopped db, api, listener and web, under the old script too.
  2. Then `pnpm --filter @punya/web test` runs on its own.

  The second step runs even when the first fails. `pnpm test` exits with a failure when either step fails. CI runs `pnpm test`, so it gets the same order. The cost is the web suite's run time, about 6 to 10 seconds, added to the gate.

- **Alternatives considered:**
  - Containers on Docker's host network, so no interfaces change. Rejected: each container would need its own Postgres port, since the suites run in parallel, and it ties the tests to Linux.
  - One container per suite. Rejected: it reduces the network changes but does not remove them.
  - A Chromium switch to ignore network changes. None was found in the pinned headless shell.

### Fix only the cause

The fix changes whatever the diagnosis shows: the test configuration, a pinned version, or a workaround in this project's configuration with an upstream bug report linked. The developer has ruled out two fixes that would only hide the cause: running every package one at a time, and retrying a failed frame. The chosen fix keeps the other packages in parallel and separates only the browser suite, the one the network changes harm.

If the cause lies upstream and no workaround within the project's configuration exists, the change returns to the developer before going further.

### Measure with the agreed series

The acceptance check is 40 consecutive full `pnpm test` runs on one unchanged commit, with every log kept. A story-frame start-up failure in any run resets the count. A failure of another kind, such as the db worker's SIGSEGV seen in T-02, is recorded but does not reset the count. The developer moved that crash to a separate change. The developer's Storybook dev server is stopped during the series, as OPS-02's new scenario assumes.

## Risks

- **Narrowing the failure may not reproduce it.** If the failure needs the full parallel gate, every diagnostic run costs about 90 seconds, at a 1-in-4 hit rate.
- **The capture itself may change the timing.** It could hide the failure. If it does, that fact is recorded and the capture is made lighter.
