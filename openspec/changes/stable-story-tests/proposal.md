## Why

About 1 full `pnpm test` in 4 fails because a Vitest browser test frame does not start up properly. When that happens, a story file stops running, or its stories run without the Playwright provider's `locators.js`. The failures happen on unchanged code, so a red gate says nothing about the commit. Design-system was accepted under a waiver for them (see its [archived evidence](../archive/2026-12-12-design-system/tasks.md)), and every later change would need the same waiver. This change finds the root cause and fixes it.

### Success condition

On one unchanged commit, 40 consecutive full `pnpm test` runs on the developer's machine pass. None has a frame start-up failure, in any of these forms:

- a frame that does not become ready within 60 seconds;
- `Failed to fetch dynamically imported module` for a start-up module;
- `Method "elementLocator" is not supported by the "playwright" provider`.

At today's rate, 40 clean runs by luck would happen about once in 100,000 series. The developer's Storybook dev server is stopped during the series.

Affected requirement: OPS-02 in `project-infrastructure`. It gains a scenario: tests run twice on the same commit give the same result.

## What Changes

- **Diagnosis:** capture the browser console and the Vite dev server's responses during failed runs, to find why a frame's start-up module fails to load or never arrives.
- **Fix:** change what the diagnosis points to, which might be the test configuration, a pinned version, or a workaround with an upstream bug report. Only root-cause fixes are in scope. Running packages one at a time or retrying failed frames would only hide the symptom, and the developer did not choose them.
- **Spec:** a new OPS-02 scenario on repeatable test results.

## Capabilities

- **Modified:** `project-infrastructure` (OPS-02).

## Impact

- `packages/web` test configuration (`vite.config.ts`) and possibly pinned test dependencies in `pnpm-lock.yaml`.
- The `pnpm test` gate and the CI check job.
- No change to product behavior.

## What is already established

| Finding                                                                               | Evidence                                                                                                              |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| The real-pointer helper is not the cause: failures happen as often or more without it | 7 in 20 runs on `41562c2`, against 3 in 20 on `d6237f1`                                                               |
| Vite does not re-optimise dependencies mid-run                                        | `DEBUG=vite:deps` logs "Hash is consistent. Skipping." on both a passing and a failing run                            |
| No other process listens on the test port (23315)                                     | `ss -ltnp` on 12 December 2026                                                                                        |
| Load may matter                                                                       | Nearly all of about 80 web-only runs passed, while about 1 in 4 full runs, which run the packages in parallel, failed |

## Decisions confirmed by the developer on 12 December 2026

- **Success:** 40 consecutive clean full `pnpm test` runs.
- **Fix kinds:** root cause only.
- **Spec:** add an OPS-02 scenario on repeatable test results.
- **Storybook dev server:** the developer stops theirs during the experiments.

## Review depth

Standard: the change adds a scenario to OPS-02 in a known capability. It has no external effects, and a test-configuration change is easy to revert. The uncertainty about the root cause belongs to the diagnosis task, not to the intent.

## Open questions

- **The root cause.** It is unknown, and the diagnosis may show it lies upstream in Vitest, Storybook's Vitest addon or Vite. If no fix within this project's configuration exists, the developer decides between a pinned workaround, waiting for upstream, or reopening the fix kinds.
- **CI.** It has not been checked whether CI shows the same failure. Pushing to check needs the developer's authorization at the time.

## Revision after T-02 · 12 December 2026

T-02 found the cause: the container suites' network changes make Chromium cancel story frames' start-up requests. The developer chose the fix, which is to run the browser suite after the other suites, and moved the db worker's SIGSEGV to a separate change. OPS-02 now requires the browser tests to run apart from the container suites, with a scenario for failures in either step. The 40-run check counts only story-frame start-up failures.

## Approval · 12 December 2026

The developer approved OPS-02's modified requirement and its new scenario, the design and tasks T-01 to T-03 in the working conversation, after reviewing revision `f8832df`. The fix is limited to the root cause, and the acceptance check is 40 consecutive clean full `pnpm test` runs.

## Approval · 12 December 2026, after T-02

The developer re-approved the revised OPS-02, design and T-03 in the working conversation, after reviewing revision `0c0fe8e`. The browser suite runs after the other packages' suites, and the db worker's SIGSEGV moves to a separate change.
