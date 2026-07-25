# Phase 7 — build & secret scan

VERIFIED by real execution.

## Build

- Command: `pnpm --filter @arcvault/web build` (Next.js 16.2.10, Turbopack)
- Result: **PASS** (exit 0)
- Output: `/app`, `/`, `/dashboard`, `/design-system`, `/_not-found`, `/icon.svg`
  all prerendered as static content
- Environments loaded: `apps/web/.env.local` (public Arc Testnet values only)
- TypeScript phase: PASS (regenerates typed routes; `/app` resolves)

## Quality gates (all PASS)

| Gate             | Command                     | Result                      |
| ---------------- | --------------------------- | --------------------------- |
| TypeScript       | `tsc --noEmit`              | PASS (exit 0)               |
| ESLint           | `eslint . --max-warnings=0` | PASS (0 errors, 0 warnings) |
| Unit tests       | `vitest run`                | PASS (42/42)                |
| Production build | `next build`                | PASS                        |

## Secret scan (source + client bundle)

Script: `/tmp/arc7_secret_scan.py`. Scans 236 source files and 158 client-bundle
files (`.next/static` + server).

| Check                                                                 | Source | Client bundle |
| --------------------------------------------------------------------- | ------ | ------------- |
| Real deployer private key                                             | 0      | 0             |
| Server-only env names (`DEPLOYER_PRIVATE_KEY`, `OWNER_ADDRESS`, etc.) | 0      | 0             |
| Real BIP39 mnemonic (12+ sequential wordlist words)                   | 0      | 0             |
| localhost production endpoints                                        | 0      | 0             |
| Zero-address configuration                                            | n/a    | 0             |

The deployer key fingerprint (sha256) was computed in-process from `.env` for
exact-match scanning; the key value was never printed.

**Note on loose-mnemonic matches:** the scan's loose 3-word regex flagged 24
locations in the bundle, all confirmed false positives — common English words
("about the nature of the error", "action") in React/Next.js minified source. A
strict 12+-sequential-word BIP39 check found zero real mnemonics.

## Client-bundle safety

- No `NEXT_PUBLIC_DEPLOYER_PRIVATE_KEY` or any server-only name appears in the
  bundle.
- The frontend reads only `NEXT_PUBLIC_*` values; server-only deployment
  variables (`DEPLOYER_PRIVATE_KEY`, role addresses) are never imported and are
  not in `apps/web/.env.local`.
- No localhost endpoints in the production bundle (`.env.local` uses the
  official Arc Testnet RPC/explorer).

## .env safety

- `.env` (root): gitignored (`.gitignore:2`), mode 600, never read by frontend
- `apps/web/.env.local`: gitignored (`.gitignore:3`), public values only
- Neither is staged for commit (verified via `git status`)

## Production Solidity

- **Unchanged.** No `.sol` files were modified in Phase 7. Source SHA-256 hashes
  match the Phase 5/6 baseline.
