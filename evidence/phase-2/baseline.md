# Phase 2 — Forensic Baseline

**Recorded:** 2026-07-22
**Starting branch:** `main`
**Starting HEAD:** `7aade632913d17b6d5c1b9caa14cf3d00b54f6ee11`
**PM2:** `arcvault-web` (id 14), pid 921552, uptime 2h, 11 restarts, online

## Working-tree status

Clean (3 untracked external inputs: apple-design.md, 2 phase-7 evidence PNGs).

## Runtime

- Port 3100: LISTEN 0.0.0.0:3100 (next-server v16.2.10, pid 921654)
- Production process working directory: omitted from public evidence.
- PM2 script: `bash -c pnpm exec next start -H 0.0.0.0 -p 3100`
- Route health: / → 200, /dashboard → 200, /app → 308→/dashboard, /design-system → 404

## Frontend tests

93 passed / 93 total across 8 test files.

## Foundry tests

218 passed / 0 failed / 0 skipped across 16 test suites.

## Solidity source hashes

- `contracts/src/ArcVault.sol`: `8d6dbc0c53f9b51502b1f238daa141a7cddc94eb646f1e2332c30a5562d16ddc`
- `contracts/src/ToolchainCheck.sol`: `d03357b82f0aeac16f85f413c7e80465e8248f40a643f4634f22f594f080bb1b`

## Deployment addresses (unchanged)

- ArcVault: `0x653921b0d95B7675f815cB38Bb14F0bCB21506b1`
- USDC: `0x3600000000000000000000000000000000000000`
- Chain: 5042002 (Arc Testnet)
- Deploy block: 52974409

## Phase 1 production component tree (preserved)

```
src/app/
  layout.tsx, page.tsx, dashboard/page.tsx, app/page.tsx, design-system/page.tsx, not-found.tsx

src/components/
  layout/app-header.tsx, app-footer.tsx
  wallet/wallet-control.tsx, network-control.tsx (legacy, not prod-imported)
  dashboard/dashboard-shell.tsx, goal-summary.tsx, balances-panel.tsx,
          activity-feed.tsx, principal-notice.tsx,
          create-goal-form.tsx, deposit-panel.tsx, withdraw-panel.tsx
  ui/button.tsx, feedback.tsx, surface.tsx, form-field.tsx, progress.tsx, icons.tsx
  tx-status.tsx, providers.tsx
```

## ABI summary (verified from deployed contract)

Write functions:

- `createChallenge(uint256 dailyAmount, uint256 requiredDays, uint32 windowDays, uint256 expectedFee) → uint256`
- `depositForToday(uint256 challengeId) → ()`
- `withdrawAll(uint256 challengeId) → ()`
- ERC-20 `approve(address spender, uint256 amount)` on USDC

Read functions:

- `activeChallengeOf(address) → uint256`
- `getChallenge(uint256) → Challenge struct`
- `platformFee() → uint256`
- `creationPaused() → bool`
- `depositsPaused() → bool`

Events (for activity):

- ChallengeCreated, DailyDepositMade, ChallengeCompleted, ChallengeClosed, PrincipalWithdrawn
