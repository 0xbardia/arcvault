# Phase 7 — Vercel configuration

Preparing the frontend for Vercel deployment without exposing secrets
(spec Section Q).

## Project structure

- Monorepo root: repository root (pnpm workspace, `packageManager: pnpm@9.15.9`)
- Frontend app: `apps/web` (`@arcvault/web`, Next.js 16.2.10)
- Shared contracts package: `packages/contracts` (consumed via `workspace:*`)

## Vercel project settings

| Setting          | Value                                                        |
| ---------------- | ------------------------------------------------------------ |
| Framework preset | Next.js                                                      |
| Root directory   | `apps/web`                                                   |
| Build command    | `next build` (inherited from preset; `pnpm build` works too) |
| Output           | `.next` (managed by Next.js preset)                          |
| Install command  | `pnpm install --frozen-lockfile`                             |
| Node version     | 20.x (matches `engines.node: >=20.20.0 <21`)                 |

Vercel detects the pnpm workspace from `packageManager` in the root
`package.json` automatically. The root directory must be set to `apps/web` so
Vercel builds the frontend package; the `workspace:*` dependency on
`@arcvault/contracts` resolves from the monorepo root.

## Environment variables (PUBLIC — safe to set in Vercel)

All of these are `NEXT_PUBLIC_` and are intended for the client bundle. They
contain no secrets.

| Variable                                   | Value (Arc Testnet)                          |
| ------------------------------------------ | -------------------------------------------- |
| `NEXT_PUBLIC_APP_NAME`                     | `ArcVault`                                   |
| `NEXT_PUBLIC_APP_URL`                      | (your Vercel deployment URL)                 |
| `NEXT_PUBLIC_ARC_CHAIN_ID`                 | `5042002`                                    |
| `NEXT_PUBLIC_ARC_CHAIN_NAME`               | `Arc Testnet`                                |
| `NEXT_PUBLIC_ARC_RPC_URL`                  | `https://rpc.testnet.arc.network`            |
| `NEXT_PUBLIC_ARC_EXPLORER_URL`             | `https://testnet.arcscan.app`                |
| `NEXT_PUBLIC_ARC_NATIVE_CURRENCY_NAME`     | `USDC`                                       |
| `NEXT_PUBLIC_ARC_NATIVE_CURRENCY_SYMBOL`   | `USDC`                                       |
| `NEXT_PUBLIC_ARC_NATIVE_CURRENCY_DECIMALS` | `18`                                         |
| `NEXT_PUBLIC_ARC_USDC_ADDRESS`             | `0x3600000000000000000000000000000000000000` |
| `NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS`    | `0x653921b0d95B7675f815cB38Bb14F0bCB21506b1` |

Set these in **both** the Preview and Production environments identically. The
`validateConfig` utility (`apps/web/src/lib/config-validation.ts`) will refuse to
enable contract actions if any is missing, blank, or points at the wrong chain —
so Preview/Production cannot silently target the wrong network.

## Variables that MUST NOT be set on Vercel

These are server-only deployment values used by the Foundry script. They must
**never** be added to Vercel (the frontend does not read them, and they must
never be `NEXT_PUBLIC_`):

- `DEPLOYER_PRIVATE_KEY`
- `OWNER_ADDRESS`
- `GUARDIAN_ADDRESS`
- `TREASURY_ADDRESS`
- `PLATFORM_FEE_USDC`

## Health / config diagnostic

A non-secret diagnostic is available via `validateConfig()`; a future
`/app/diagnostic` route could render the redacted config check (chain id, RPC
host, USDC/vault addresses, bytecode-present flag) without exposing any secret.
For the MVP, the diagnostic is a pure function exercised by the test suite.

## Deployment status (this run)

Vercel deployment was **not performed** in this run: no Vercel CLI, no
`VERCEL_TOKEN`, and no `.vercel/` project linkage exist in this environment
(re-confirmed on resume 2026-07-22). Fabricating a deployment is forbidden by
the spec. All local build, test, and secret-scan gates pass; the app is
Vercel-ready once the public variables are set. The exact user steps are in
`evidence/phase-7/vercel-deployment.md`.

**Status: VERCEL DEPLOYMENT BLOCKED (external authorization required).**
Per spec Q.11, this yields a CONDITIONAL PASS since all functional gates pass.
