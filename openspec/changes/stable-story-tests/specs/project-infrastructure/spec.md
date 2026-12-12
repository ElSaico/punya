## MODIFIED Requirements

### Requirement: OPS-02

The repository SHALL define its workspace quality checks and run CI for pull requests and pushes to main. The browser tests SHALL run apart from the test suites that start containers, so that a container's network changes cannot abort a test frame's start-up.

#### Scenario: The CI check job runs

- **WHEN** the CI check job runs
- **THEN** it installs locked dependencies and runs lint, typecheck and tests. Other branch pushes are outside the present trigger.

#### Scenario: Tests run again on the same commit

- **WHEN** `pnpm test` runs repeatedly on one unchanged commit, with no other test or dev server running
- **THEN** no Vitest browser test frame fails to start up: none misses the 60-second ready deadline, fails to fetch a start-up module, or runs without its browser provider's locators.

#### Scenario: A suite fails

- **WHEN** a test in any package fails, whether it runs alongside the others or in the browser suite
- **THEN** `pnpm test` still runs every suite and exits with a failure.
