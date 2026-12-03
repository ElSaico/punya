# Monorepo scaffold and CI

Status: resolved

Run `git init`, then set up a pnpm workspace with the packages `domain`, `db`, `listener`, `api` and `web` (SvelteKit on the Cloudflare adapter, plus Storybook). Configure shared TypeScript, ESLint and Prettier, and Vitest. Add a GitHub Actions workflow that runs lint, typecheck and tests on every push and pull request. See `.scratch/v1/spec.md`, Architecture.

## Acceptance
- `pnpm install && pnpm lint && pnpm typecheck && pnpm test` pass on a clean clone.
- `pnpm --filter web dev` and `pnpm --filter web storybook` both start.

## Comments

**2026-11-30, implemented.**
- **Toolchain:** pnpm 12 (installed via mise) and Node 26.
- **Workspace:** packages under `packages/` with the names `@punya/{domain,db,listener,api,web}`. Internal packages export their TypeScript source directly, so there is no build step; `listener` and `api` run under Node's native type stripping.
- **Root config:** one ESLint flat config (TypeScript, Svelte and Storybook rules) and one Prettier config for the whole repo. Shared compiler options live in `tsconfig.base.json`.
- **Commands:** `pnpm lint`, `pnpm typecheck` and `pnpm test` run at the root; typecheck and test fan out to each package.
- **web:** scaffolded with `sv` 1.7.1 (Cloudflare Workers adapter, Vitest), then Storybook 10 added with docs only. Interaction tests (the Vitest addon and Playwright) are left for issue 10.
- **Placeholders:** each package has a trivial test, and `web` has a Wordmark component with one story.
- **CI:** `.github/workflows/ci.yml` runs lint, typecheck and test on every push and pull request.
- **Verified:** a clean copy of the tracked files passes install, lint, typecheck and test. `pnpm --filter web dev` and `pnpm --filter web storybook` both start.
- **TypeScript:** stays on 6.0 because `sv` pins it and typescript-eslint doesn't support 7 yet.
