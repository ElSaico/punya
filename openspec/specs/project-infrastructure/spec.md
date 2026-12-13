# Project Infrastructure

## Purpose

Capture the adopted project infrastructure contract for Punya.

## Requirements

### Requirement: OPS-01

The architecture SHALL place the API, listener and PostgreSQL/PostGIS backend on one VPS behind Cloudflare and keep the project non-commercial.

#### Scenario: Planning production infrastructure or monetisation

- **WHEN** planning production infrastructure or monetisation
- **THEN** the accepted hosting and non-commercial decisions govern the proposal. Production provisioning is pending.

[Evidence](../../../docs/adr/0001-backend-on-a-vps-not-cloudflare.md)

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

### Requirement: DB-01

The data store SHALL preserve system coordinates in three dimensions, expose indexed distance searches through PostGIS and retain the observation timestamps needed for freshness checks.

#### Scenario: Find systems around a reference point

- **WHEN** the database receives a point and a maximum distance
- **THEN** the query uses three-dimensional distance and returns nearby systems in nearest-first order.

[Spatial query tests](../../../packages/db/src/systems-within.test.ts) · [Schema](../../../packages/db/src/schema.ts)
