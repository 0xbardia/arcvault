# Phase 7 — known limitations & deferred items

Distinguishes verified facts from MVP limitations and explicitly deferred
Phase 8 / Phase 9 work.

## MVP limitations (in scope, documented honestly)

1. **Activity history is bounded, not indexed.** `useUserActivity` scans logs
   from the deployment block (52974409) forward via `eth_getLogs`. There is no
   centralized indexer in this project. For very long histories this could hit
   RPC range limits; a manual Refresh is provided. The scan is correct within
   its window and de-duplicates by `(txHash, logIndex)`.

2. **Single active challenge per user.** The contract enforces
   `activeChallengeOf[user] != 0` → revert. The UI reflects this: a user with an
   active goal sees deposit/withdraw for that goal; a user without one sees the
   create form. Historical closed goals are visible in activity, not as
   separate cards (MVP scope).

3. **One deposit per UTC day.** Contract-enforced (`AlreadyDepositedToday`).
   The deposit button is always available but a same-day second deposit reverts
   with a clear error.

4. **Receipt validation is status-based for MVP.** The write runner confirms
   `receipt.status === "success"`; richer event-shape validation (specific
   topic0 presence per flow) is stubbed but can be tightened without changing
   the state model. No success is shown before a confirmed receipt.

5. **No wallet auto-prompt.** Connect and network-switch are strictly
   user-gesture-bound (no `useEffect` triggers them).

6. **Wrong-network add-chain** relies on the wallet honoring
   `wallet_addEthereumChain`. If a wallet does not support it, the user is
   shown the switch error and must add the network manually.

## Deferred to Phase 8 (UI/UX polish & motion) — NOT done

- Visual identity refinement, decorative motion, micro-animations
- Polished empty-state illustrations
- Animation on balance/progress transitions
- Any aesthetic refinement beyond "usable and correct"

## Deferred to Phase 9 (full QA & production readiness) — NOT done

- Mainnet readiness, production hardening
- Performance budgets, bundle-size analysis beyond the secret scan
- Load/stress testing of the RPC path
- Full cross-browser matrix (Phase 7 used Chromium only)
- Accessibility audit beyond blocking fixes (WCAG AAA, screen-reader pass)
- Monitoring, error reporting, analytics

## Verified facts

- ArcVault is deployed and source-verified on Arc Testnet (Phase 6).
- The frontend uses the generated ABI and the verified deployment registry.
- All writes are fail-closed: wallet connected + correct chain + resolved vault
  - deployed bytecode present + (for create/deposit) sufficient allowance.
- No private key is ever read by the frontend or shipped in the client bundle.
- No mainnet transactions are possible (no mainnet chain is configured).

## External blockers preventing a full PASS (confirmed on resume, 2026-07-22)

These are NOT frontend defects — they are environmental limitations outside the
repository:

1. **Vercel Production deployment not performed.** The environment has no Vercel
   CLI, no `VERCEL_TOKEN`, and no project linkage. The app is Vercel-ready and
   the exact user steps are in `vercel-deployment.md`. Not fabricated.
2. **Real browser-wallet UI flow not executed.** The environment's Chromium
   (playwright-cli) has no injected EIP-1193 wallet, so connect/switch/create/
   approve/deposit/withdraw cannot be driven through the UI here. The contract
   flows were proven live via cast in Phase 6 (see
   `browser-wallet-transactions.json`) and the frontend decision logic is unit-
   tested, but that is not the same as a browser-wallet E2E. A manual checklist
   is in `browser-wallet-e2e.md`.

Either blocker, once closed by the user (deploy to Vercel; run the manual wallet
checklist against the public URL), would lift the verdict from CONDITIONAL PASS
to PASS, assuming no defect surfaces during those runs.
