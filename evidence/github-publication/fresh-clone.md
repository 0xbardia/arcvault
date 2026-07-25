# Fresh-clone reproducibility test

## Setup

- Source: local clone from `<private-source-repository>` into `<temporary-fresh-clone>`
- Pre-existing: `.env` was not copied
- Environment: `cp .env.example apps/web/.env.local`

## Steps and results

| Step             | Command                                                   | Result                                                       | Duration |
| ---------------- | --------------------------------------------------------- | ------------------------------------------------------------ | -------- |
| Clone            | `git clone <private-source-repository> <temporary-fresh-clone>` | PASS                                                         | ~2s      |
| Install          | `pnpm install --frozen-lockfile`                          | PASS (498 packages)                                          | ~14s     |
| Environment      | `cp .env.example apps/web/.env.local`                     | PASS                                                         | <1s      |
| TypeScript       | `pnpm typecheck`                                          | PASS                                                         | ~30s     |
| ESLint           | `pnpm lint`                                               | PASS (0 warnings)                                            | ~15s     |
| Frontend tests   | `pnpm --filter @arcvault/web test`                        | PASS (193/193)                                               | ~28s     |
| Production build | `pnpm build:web`                                          | PASS                                                         | ~45s     |
| Foundry setup    | `forge install foundry-rs/forge-std`                      | PASS (v1.16.2)                                               | ~10s     |
| Forge format     | `pnpm contracts:fmt:check`                                | PASS                                                         | ~2s      |
| Forge build      | `pnpm contracts:build`                                    | PASS (lint warnings only — unsafe-typecast in deploy script) | ~10s     |
| Forge tests      | `pnpm contracts:test`                                     | PASS (218/218)                                               | ~10s     |

## Workarounds required

1. **Forge from pnpm**: `forge` binary comes from `@foundry-rs/forge` devDependency, NOT system-installed. Must use `pnpm exec forge` or run via `pnpm contracts:*` scripts. The README should document this.

2. **forge-std install**: `contracts/lib/` is gitignored and must be populated before contract work. Run `cd contracts && pnpm exec forge install foundry-rs/forge-std`. This is documented in `.gitignore` comments but not explicitly in the README. Works as documented.

3. **Environment setup**: `cp .env.example apps/web/.env.local` works. No secret values needed for development/build/test.

## README instruction sufficiency

- `git clone`, `pnpm install`, `cp .env.example apps/web/.env.local`, `pnpm dev` — all present and correct.
- forge-std dependency is noted in `.gitignore` comment but not in README local-dev section; the CI workflow handles it explicitly. Added to `docs/local-development.md`.
- Test commands match available scripts.

## Verdict

**PASS** — Fresh clone from sanitized repository produces working development, build, and test environment with no missing prerequisites or hidden dependencies.
