## 1. Stable story tests

Owner: agent, with the developer owning T-01. Claim: none.

Series run the full `pnpm test` from the project root on the developer's machine, keeping every run's log, with the developer's Storybook dev server stopped.

- [x] 1.1 T-01 Stop the Storybook dev server. Owner: developer. Blockers: none.
  - **Scope:** stop the `pnpm --filter @punya/web storybook` server on port 6006 for the length of the experiments, and say when it is down.
  - **Check:** nothing listens on 6006.
- [ ] 1.2 T-02 Baseline without Storybook, and diagnosis. Owner: agent. Blockers: T-01.
  - **Scope:**
    - run 20 full `pnpm test` runs on the approved commit without the Storybook server, to see whether it plays a part;
    - capture the browser console, failed requests and server timing during failed runs, as `design.md` describes;
    - write up the cause, citing the logs.
  - **Check:** the evidence names the failing request or step and why it fails, and says whether the Storybook server or load plays a part.
  - **If the cause cannot be found:** record what was ruled out, and take the change back to the developer.
- [ ] 1.3 T-03 Fix the cause. Owner: agent. Blockers: T-02.
  - **Scope:** the smallest root-cause fix the diagnosis supports. If it needs an upstream report or a change to a pinned version, the developer authorizes it first.
  - **Check:**
    - a reproduction of the cause fails before the fix and passes after it, kept as a regression check where the test tooling allows;
    - 40 consecutive full `pnpm test` runs on the fix commit pass, with every log kept;
    - every gate in `openspec/casd.toml` passes on that commit.

## Evidence

- T-01, 12 December 2026: the developer stopped their Storybook dev server and said so in the working conversation. `ss -ltn` showed nothing listening on 6006. Result: passed.

## Story coverage

None: this change fixes the test tooling, from the evidence in the [archived design-system tasks](../archive/2026-12-12-design-system/tasks.md).
