# Phase 1 — Architecture Plan

## Product journey

ArcVault is a self-custodial onchain savings-habit product on Arc Testnet.

1. **Discover** — User lands on `/`, understands what ArcVault is (savings habit,
   not yield, not custody, not investment).
2. **Enter** — User clicks a single primary CTA → `/dashboard`.
3. **Connect** — User connects their wallet on Arc Testnet.
4. **Create** — User creates a saving goal (daily amount, required days, window).
5. **Deposit** — User approves USDC and deposits once per UTC day.
6. **Monitor** — User sees progress, principal, streak, deadline.
7. **Withdraw** — User withdraws their recorded principal at any time.

## Route hierarchy

```
/              → Public landing page (new)
/dashboard     → Sole application interface (new)
/app           → permanentRedirect("/dashboard") (already correct)
/design-system → notFound() in production (already correct)
/*             → 404
```

No competing experiences. `/dashboard` is the only application surface.

## Page hierarchy — Landing (`/`)

1. **Header** — wordmark, one primary CTA (Open app)
2. **Hero** — value proposition + savings-habit positioning + CTA
3. **Product flow** — create → deposit → monitor → withdraw (editorial steps)
4. **Product model** — self-custodial / no yield / no custody / no investment
5. **Product preview** — real interface composition (no fake values)
6. **Testnet disclosure** — explicit, calm, not alarming
7. **Footer** — wordmark, contract link, testnet warning

## Page hierarchy — Dashboard (`/dashboard`)

1. **Product header** — wordmark, wallet/network control
2. **Contextual introduction** — what this page is, adapts to state
3. **Savings overview** — balances (connected only)
4. **Goals area** — active goal or empty state
5. **Selected goal detail** — progress, principal, target, facts (connected+goal)
6. **Contextual actions** — deposit/withdraw/create (progressive disclosure)
7. **Activity area** — recent events (connected only)
8. **Testnet disclosure** — footer warning

## Dashboard information architecture

State machine drives the entire view:

```
mounted (SSR shell)
  └→ disconnected
       body: "Connect your wallet..."
       CTA: Connect Wallet
       no fake data
  └→ wrong-network
       body: "Switch to Arc Testnet..."
       CTA: Switch to Arc Testnet
       no write actions enabled
  └→ config-unavailable
       body: resolved.reason
       no actions
  └→ connected (correct network)
       └→ no active goal → empty state + Create Goal CTA
       └→ active goal → goal detail + contextual actions + activity
       └→ loading → skeleton/spinner
       └→ error → error state with retry
```

## Component boundaries

### Visual/presentation components (no contract logic)

```
components/primitives/
  Button.tsx          — variants: primary, secondary, quiet, danger
  IconButton.tsx      — icon-only button
  Surface.tsx         — card container (variant: flat, raised, inset)
  Divider.tsx         — horizontal rule
  Badge.tsx           — status pill
  ProgressBar.tsx     — accessible progress indicator
  Spinner.tsx         — loading spinner
  Skeleton.tsx        — content placeholder
  Eyebrow.tsx         — section label/kicker
  StatField.tsx       — label + value pair (for facts grids)

components/feedback/
  Alert.tsx           — info/success/warning/error notice
  StatePanel.tsx      — full-area loading/empty/error state
  TxStatusPanel.tsx   — transaction lifecycle display

components/forms/
  FormField.tsx       — label + input + helper/error
  TextInput.tsx       — text input
  AmountInput.tsx     — USDC amount input with parsing hint
  SelectInput.tsx     — select dropdown
```

### Domain components (own presentation, delegate data to hooks)

```
components/goals/
  GoalSummary.tsx     — the selected goal's progress + facts
  GoalEmpty.tsx       — "no active goal" with create CTA
  CreateGoalForm.tsx  — form with validation + summary + tx states

components/transactions/
  DepositPanel.tsx    — deposit action (contextual to goal)
  WithdrawPanel.tsx   — withdraw action (contextual to goal)
  ApprovalGate.tsx    — approval step (shared by create + deposit)

components/activity/
  ActivityFeed.tsx    — recent events list
```

### Wallet-facing interfaces

```
components/wallet/
  WalletControl.tsx   — connect/disconnect/switch unified control
  NetworkStatus.tsx   — network badge
```

### Transaction-facing interfaces

```
components/transactions/
  TxReceipt.tsx       — hash + explorer link + state
```

### Data adapters (existing, preserved — NOT rebuilt)

```
hooks/useWallet.ts          → useWallet(), useEnsureArcTestnet()
hooks/useArcVaultReads.ts   → all contract read hooks
hooks/useWriteRunner.ts     → write-transaction runner
hooks/useUserActivity.ts    → event-log activity scanner
```

### Layout components

```
components/layout/
  AppHeader.tsx       — wordmark + wallet control + CTA
  AppFooter.tsx       — statement + meta + warning
```

## State boundaries

- **Wallet state** — owned by wagmi (useAccount, useChainId). Accessed via useWallet().
- **Contract read state** — owned by react-query via wagmi hooks. Accessed via
  useArcVaultReads hooks.
- **Transaction state** — owned by useWriteRunner(). Exposes TxState from tx-state.ts.
- **Form state** — local to each form component (useState).
- **Dashboard orchestration state** — local to the dashboard page component (useState
  for `showCreate`, `version` refetch trigger).

## Rules

1. Visual components never import wagmi/viem directly.
2. Domain components import hooks from `hooks/`, never call RPC directly.
3. The dashboard page component orchestrates state branching but delegates
   rendering to domain/presentation components.
4. No single component exceeds ~120 lines.
5. Form state is preserved across recoverable failures (input not cleared on error).

## Responsive behavior

### Desktop (≥ 1024px)

- Landing: asymmetric editorial layout, intentional whitespace
- Dashboard: primary content (goal + actions) + contextual sidebar (activity)
- Full type scale active
- Hover states active

### Tablet (768–1023px)

- Landing: single-column with maintained hierarchy
- Dashboard: stacked sections, sidebar becomes full-width below

### Mobile (< 768px)

- Landing: composed mobile layout (not desktop shrunk)
- Dashboard: single column, touch targets ≥ 44px
- No horizontal scroll
- Forms stack vertically

### Zoom

- 100% and 125% both verified
- rem/em-based spacing scales with zoom

## Mobile behavior

- Touch targets ≥ 44×44px (Apple HIG)
- No hover-dependent interactions
- Dialogs become bottom sheets (max-height 85svh)
- Sticky header collapses to wordmark + wallet only
- Forms: full-width inputs, stacked actions

## Desktop behavior

- Intentional asymmetry — not centered SaaS template
- Primary CTA in header
- Hover microinteractions (color shift, no layout shift)
- Max content width: 76rem (dashboard), 90rem (landing)

## Accessibility structure

- Semantic landmarks: `<header>`, `<main>`, `<nav>`, `<aside>`, `<footer>`
- Heading hierarchy: one `<h1>` per page, logical `<h2>` → `<h3>` nesting
- Skip link to `#main-content`
- `:focus-visible` rings at 3px, 3:1 contrast, never animated on appearance
- `aria-live="polite"` for transaction status and loading states
- `aria-live="assertive"` for errors
- `role="alert"` for error state panels
- `role="status"` for loading/success states
- All interactive elements keyboard accessible
- Dialog: focus trap + Escape to close + focus restoration
- No color-only meaning (icons accompany status colors)

## Motion principles

1. Immediate feedback on interaction (press → scale 0.97 on pointer-down)
2. Motion is interruptible (no lockout during transitions)
3. Critically damped springs by default (no overshoot on UI state changes)
4. transform + opacity only (never layout properties)
5. `prefers-reduced-motion` → ≤150ms opacity crossfade, no slide/spring
6. `prefers-reduced-transparency` → solid backgrounds, no backdrop-filter
7. `prefers-contrast: more` → stronger borders, higher contrast
8. No decorative continuous animation
9. Motion never delays an action
10. Motion never hides a state change behind animation

## Data-interface boundaries for Phase 2

Phase 1 leaves clean typed interfaces:

```typescript
// hooks/useWallet.ts — preserved, unchanged
// hooks/useArcVaultReads.ts — preserved, unchanged
// hooks/useWriteRunner.ts — preserved, unchanged
// hooks/useUserActivity.ts — preserved, unchanged
// lib/contracts.ts — preserved, unchanged
// lib/token.ts — preserved, unchanged
// lib/tx-state.ts — preserved, unchanged
```

Phase 2 wires the new presentation components to these existing hooks.
No new hooks needed — the data layer is complete.

## Components intentionally deferred to Phase 2

- Real MetaMask transaction flow certification
- Final Create Goal transaction wiring (uses existing useWriteRunner in Phase 1)
- Final approval wiring (uses existing useWriteRunner in Phase 1)
- Final deposit wiring (uses existing useWriteRunner in Phase 1)
- Final withdrawal wiring (uses existing useWriteRunner in Phase 1)
- RPC resilience certification
- End-to-end transaction certification
- State-story fixture harness (Phase 1 uses the real hooks with live data;
  presentation validation is done by connecting/disconnecting wallet)
