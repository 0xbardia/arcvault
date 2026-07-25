# Phase 1 — Forensic Baseline

**Recorded:** 2026-07-22
**Starting branch:** `main`
**Starting commit:** `8fcbdaff4db998d4ddcec3963b329b86490a2537`
**PM2 service:** `arcvault-web` (id 14) — online, pid 767375, uptime 3h, 9 restarts

## Working-tree status at baseline

Modified (uncommitted):

- `.env.example`
- `apps/web/src/lib/config-validation.test.ts`
- `apps/web/src/lib/config-validation.ts`
- `apps/web/src/lib/web3/config.ts`

Untracked:

- `apple-design.md` (authoritative design reference)
- Pre-existing live baseline screenshots were intentionally excluded from public evidence.

These uncommitted changes are valid security/runtime fixes from the Phase 7 hardening
pass (config validation hardening, rate-limited transport). They are preserved.

## Current frontend route structure

| Route            | File                                      | Status                                                 |
| ---------------- | ----------------------------------------- | ------------------------------------------------------ |
| `/`              | `apps/web/src/app/page.tsx`               | Phase 3 landing (to be replaced)                       |
| `/dashboard`     | `apps/web/src/app/dashboard/page.tsx`     | Phase 7 live dashboard (to be replaced)                |
| `/app`           | `apps/web/src/app/app/page.tsx`           | Permanent redirect to `/dashboard` (already correct)   |
| `/design-system` | `apps/web/src/app/design-system/page.tsx` | Dev-only, `notFound()` in production (already correct) |
| `/404`           | `apps/web/src/app/not-found.tsx`          | 404 page                                               |

## Current component tree

```
src/app/
  layout.tsx           — root layout (TestnetBanner + Providers)
  page.tsx             — landing page
  dashboard/page.tsx   — dashboard route
  app/page.tsx         — redirect to /dashboard
  design-system/page.tsx — dev-only preview
  not-found.tsx
  globals.css

src/components/
  providers.tsx        — WagmiProvider + QueryClient
  tx-status.tsx        — transaction status panel
  ui/
    button.tsx         — Button, IconButton
    confirmation-dialog.tsx
    feedback.tsx       — Alert, StatusBadge, Skeleton, Loading/Empty/Error states
    form-field.tsx     — FormField, Input, Select, Checkbox
    icons.tsx          — 7 SVG icons
    progress.tsx       — ProgressBar
    surface.tsx        — Badge, Divider, Surface
  layout/
    site-header.tsx
    site-footer.tsx
  wallet/
    wallet-button.tsx
    network-control.tsx
  dashboard/
    live-dashboard.tsx — main dashboard orchestrator
    balances-panel.tsx
    goal-detail.tsx
    activity-list.tsx
  flows/
    create-goal-form.tsx
    deposit-flow.tsx
    withdraw-flow.tsx
  product/
    testnet-banner.tsx
    challenge.tsx
    financial.tsx
    transaction-status.tsx

src/hooks/
  useWallet.ts
  useArcVaultReads.ts
  useUserActivity.ts
  useWriteRunner.ts

src/lib/
  config-validation.ts
  contracts.ts
  token.ts
  tx-state.ts
  web3/config.ts
```

## Reusable technical primitives (PRESERVED)

These are independent of the old UI and must NOT be rebuilt:

### Contracts & ABI

- `packages/contracts/src/index.ts` — verified ArcVault ABI, deployment registry,
  ARC_TESTNET_USDC address, USDC_DECIMALS
- `packages/contracts/src/abi/ArcVault.json` — generated ABI (source of truth)

### Web3 config

- `apps/web/src/lib/web3/config.ts` — `arcConfig`, `web3Config`, rate-limited
  transport, `ARC_TESTNET_CHAIN_ID = 5_042_002`
- `apps/web/src/lib/config-validation.ts` — `validateConfig()`, fail-closed logic

### Contract safety

- `apps/web/src/lib/contracts.ts` — `resolveVault()`, `canUseArc()`,
  `getWriteSafetyError()`, `explorerAddressUrl()`, `explorerTxUrl()`

### Token math

- `apps/web/src/lib/token.ts` — `parseUsdc()`, `formatUsdc()`, `formatUsdcFixed()`,
  `shortenAddress()`, `bigIntToPercent()`, bigint-only arithmetic

### Transaction state machine

- `apps/web/src/lib/tx-state.ts` — `TxState` type, `isTerminal()`, `isBusy()`,
  `txLabel()`, `classifyWalletError()`, `isReceiptTimeout()`, `humanizeError()`

### Hooks

- `apps/web/src/hooks/useWallet.ts` — `useWallet()`, `useEnsureArcTestnet()`
- `apps/web/src/hooks/useArcVaultReads.ts` — all contract read hooks
- `apps/web/src/hooks/useWriteRunner.ts` — write-transaction runner with safety gates
- `apps/web/src/hooks/useUserActivity.ts` — event-log activity scanner

### Providers

- `apps/web/src/components/providers.tsx` — WagmiProvider + QueryClientProvider

## Disposable UI (to be replaced)

- `apps/web/src/app/page.tsx` (Phase 3 landing)
- `apps/web/src/components/dashboard/live-dashboard.tsx`
- `apps/web/src/components/dashboard/balances-panel.tsx`
- `apps/web/src/components/dashboard/goal-detail.tsx`
- `apps/web/src/components/dashboard/activity-list.tsx`
- `apps/web/src/components/flows/*.tsx` (form flows — presentation rebuilt, logic hooks reused)
- `apps/web/src/components/layout/site-header.tsx` / `site-footer.tsx`
- `apps/web/src/components/wallet/*.tsx` (presentation rebuilt)
- `apps/web/src/components/product/challenge.tsx` (demo-only fixtures)
- `apps/web/src/components/product/financial.tsx` (demo fee breakdown with hardcoded values)
- `apps/web/src/components/product/transaction-status.tsx` (demo)
- `apps/web/src/styles/components.css` (Phase 3/7 component CSS — replaced)
- `tokens.css` (Phase 3 tokens — replaced)

## Legacy paths

- `/design-system` — dev-only (notFound in prod). Already correct. Keep.
- `/app` — redirects to `/dashboard`. Already correct. Keep.
- No other preview/demo routes exist in production.

## Visual weaknesses

1. **Generic SaaS template feel.** The landing uses a predictable
   hero → truth-strip → split-section → dark-band → split-section → trust-register
   rhythm that reads as interchangeable crypto/fintech.
2. **Weak desktop layout.** The dashboard is a basic two-column grid
   (primary + sidebar) with stacked cards — no editorial hierarchy, no focal point.
3. **Phase 3 design-system page is a gallery of demo components** —
   disconnected from the actual product, with hardcoded "Demonstration data" values.
4. **Excessive border density.** Every section is wrapped in bordered cards
   (`border: 1px solid var(--color-rule-strong)`) creating visual clutter.
5. **No distinctive identity.** Cobalt-blue accent + Space Grotesk is clean but
   generic — nothing ties it to ArcVault's savings-habit positioning.
6. **Landing CTA is weak.** "Open dashboard" text link, not a primary button.
7. **Dashboard intro lacks context.** No clear product framing for the connected
   or disconnected states.

## Architectural weaknesses

1. **LiveDashboard is a monolithic 216-line orchestrator** that owns all state
   branching (disconnected, wrong-network, unavailable, loading, connected-empty,
   connected-goal).
2. **Dashboard actions are always visible.** Deposit and Withdraw flows render
   permanently side-by-side rather than being contextual to the selected goal.
3. **Demo fixtures mixed with production components.** `financial.tsx` shows
   hardcoded "125.00 USDC" and "5.00 USDC" values.
4. **No clear visual/domain/data-adapter separation.** Components directly
   import wagmi hooks and call contract reads inline.

## Preserved security logic

- Fail-closed config validation (`validateConfig()` → `web3Config = null` when invalid)
- Chain ID enforcement (5042002 only)
- Bytecode verification before writes (defense in depth)
- Registry/config address cross-check
- Zero-address rejection
- Rate-limited transport (1 req/s for Arc RPC)
- Write safety gates (`getWriteSafetyError()` — account, chain, resolved, target, bytecode)
- No wallet autoconnect on page load
- Server-only secrets never NEXT_PUBLIC_
- `resolveVault()` is the single write-gate precondition

## Baseline screenshots

- Historical Phase 1 screenshots were intentionally excluded from public evidence.

## Baseline runtime health

- HTTP 200 on `/` and `/dashboard`
- Console: 0 errors, 0 warnings
- All first-party requests return 200
- No RPC 429 errors during baseline capture
- PM2 stable
