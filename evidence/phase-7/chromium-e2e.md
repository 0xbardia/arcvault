# Phase 7 — Chromium MVP E2E

VERIFIED by real execution against the production build served at
Local production preview (Next.js, local environment pointing at Arc
Testnet). Tool: playwright-cli 0.1.17 (Chromium).

## Routes exercised

- `/` (landing) — HTTP 200
- `/app` (live MVP dashboard) — HTTP 200
- `/dashboard` (preserved Phase 3 shell) — HTTP 200

## Console / network results

| Route        | Console errors | Console warnings | Failed requests |
| ------------ | -------------- | ---------------- | --------------- |
| `/`          | 0              | 0                | 0               |
| `/app`       | 0              | 0                | 0               |
| `/dashboard` | 0              | 0                | 0               |

A React #418 hydration error was found on the first run (wagmi state differs
between SSR and client). Root cause: `LiveDashboard` rendered wallet-dependent
text during SSR. Fixed by adding a `mounted` guard so the server HTML and the
first client render agree (stable shell until mount). Re-verified: 0 errors.

## Responsive layout (programmatic overflow check)

`document.body.scrollWidth > window.innerWidth` per viewport on `/app`:

| Viewport            | Overflow | Banner  | Network guard     |
| ------------------- | -------- | ------- | ----------------- |
| 1920×1080 (desktop) | false    | present | dormant (correct) |
| 768×1024 (tablet)   | false    | present | dormant (correct) |
| 390×844 (mobile)    | false    | present | dormant (correct) |

`/` and `/dashboard` at mobile (390px): no overflow.

## Disconnected state (verified via accessibility snapshot)

`/app` with no wallet connected renders:

- Testnet MVP banner ("Arc Testnet (testnet) preview. Testnet funds have no
  real-world value…")
- H1 "ArcVault — Testnet MVP"
- "Connect wallet" button (disabled write path; no auto-prompt)
- Self-custodial note ("ArcVault never holds your wallet keys")
- Network guard region present but empty (correctly dormant without a wallet)

## Zoom

- 100%: clean (all viewports above)
- 125% (desktop): layout intact; screenshot captured

## Screenshots

In `evidence/phase-7/screenshots/`:

- Historical browser captures were excluded from public evidence.

## NOT executed in this run (honest gaps)

- **Live wallet-connected flow** (connect → switch → create → approve → deposit
  → withdraw) was NOT clicked through in a real browser wallet. playwright-cli
  runs a bare Chromium without an injected Arc-Testnet wallet extension, so the
  connected dashboard (balances, create form, deposit/withdraw) could not be
  exercised end-to-end in the browser. The underlying contract flows were
  proven against the live contract in Phase 6 (cast smoke test: create →
  same-day-deposit revert → unauthorized revert → withdraw → accounting
  reconciles). The frontend wiring targets the same ABI and is unit-tested for
  its decision logic (validation, tx state, resolveVault fail-closed).
- **Second-wallet isolation** in-browser: not executed (same wallet limitation).
- **Mid-session account/chain change**: not executed (requires a real wallet).

These are the deferred items that would normally require either a wallet-equipped
browser or a wagmi mock-client harness; the latter is proportionate to Phase 9's
full QA scope.
