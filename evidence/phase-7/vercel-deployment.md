# Phase 7 — Vercel deployment

## Status: VERCEL DEPLOYMENT BLOCKED (external authorization required)

A Vercel Production deployment was **not performed**. This is an external-only
blocker: no Vercel credentials or project authorization exist in this
environment. No deployment was fabricated.

## Environment inspection (2026-07-22)

| Check                              | Result           |
| ---------------------------------- | ---------------- |
| `vercel` CLI installed             | NO (not on PATH) |
| `VERCEL_TOKEN` env var             | NOT set          |
| `VERCEL_ORG_ID` env var            | NOT set          |
| `.vercel/project.json` (repo root) | absent           |
| `apps/web/.vercel/project.json`    | absent           |
| Vercel.com reachable               | YES (HTTP 200)   |

Because there is no token and no project linkage, the CLI cannot authenticate
and no deployment can be created or validated from this environment.

## What is required to unblock (exact user steps)

The frontend is Vercel-ready. To deploy, a user with Vercel authorization runs:

```bash
cd <repository-root>
npm i -g vercel            # install the CLI once
vercel login               # interactive; authenticate in browser

# Link the project (root directory = apps/web)
cd apps/web
vercel link                # accept/confirm project + scope

# Set the PUBLIC environment variables (Preview and Production identical).
# These contain NO secrets — all are NEXT_PUBLIC_, safe for the client bundle.
vercel env add NEXT_PUBLIC_APP_NAME production preview
vercel env add NEXT_PUBLIC_APP_URL production preview
vercel env add NEXT_PUBLIC_ARC_CHAIN_ID production preview
vercel env add NEXT_PUBLIC_ARC_CHAIN_NAME production preview
vercel env add NEXT_PUBLIC_ARC_RPC_URL production preview
vercel env add NEXT_PUBLIC_ARC_EXPLORER_URL production preview
vercel env add NEXT_PUBLIC_ARC_NATIVE_CURRENCY_NAME production preview
vercel env add NEXT_PUBLIC_ARC_NATIVE_CURRENCY_SYMBOL production preview
vercel env add NEXT_PUBLIC_ARC_NATIVE_CURRENCY_DECIMALS production preview
vercel env add NEXT_PUBLIC_ARC_USDC_ADDRESS production preview
vercel env add NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS production preview

# Production deploy
vercel --prod
```

**Required public variable values** (see `docs/frontend/phase-7-vercel-configuration.md`):
NEXT_PUBLIC_ARC_CHAIN_ID=5042002, NEXT_PUBLIC_ARC_RPC_URL=https://rpc.testnet.arc.network,
NEXT_PUBLIC_ARC_EXPLORER_URL=https://testnet.arcscan.app,
NEXT_PUBLIC_ARC_NATIVE_CURRENCY_*=USDC/18,
NEXT_PUBLIC_ARC_USDC_ADDRESS=0x3600000000000000000000000000000000000000,
NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS=0x653921b0d95B7675f815cB38Bb14F0bCB21506b1.

## Variables that MUST NOT be set on Vercel (server-only)

- `DEPLOYER_PRIVATE_KEY`, `OWNER_ADDRESS`, `GUARDIAN_ADDRESS`, `TREASURY_ADDRESS`,
  `PLATFORM_FEE_USDC` — Foundry deployment-only values; the frontend never reads
  them and they must never be `NEXT_PUBLIC_`.

## Fail-closed guarantee

`validateConfig()` (`apps/web/src/lib/config-validation.ts`) refuses to enable
contract actions if any required variable is missing, blank, zero-address, or
points at the wrong chain. Preview and Production therefore cannot silently
target the wrong network — the app loads in read-only mode if misconfigured.

## No fabricated result

No deployment ID, URL, or build log is recorded here, because no deployment
occurred. Per spec Section B.2/B.4, the blocker is reported exactly and the
verdict remains CONDITIONAL PASS.
