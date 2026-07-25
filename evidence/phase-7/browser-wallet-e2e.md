# Phase 7 — Browser-wallet E2E

## Status: NOT executed end-to-end (environment cannot automate a browser wallet)

A real browser-wallet end-to-end flow (connect → switch → create → approve →
deposit → withdraw through the UI) was **not executed**. This is an honest,
external gap: this environment has no injected-wallet automation capability.

## Environment inspection (2026-07-22)

| Check                                   | Result                                          |
| --------------------------------------- | ----------------------------------------------- |
| MetaMask / wallet extension installed   | NO (only npm package-name caches, no extension) |
| Chrome profile with extensions          | absent                                          |
| Playwright persistent wallet profile    | absent                                          |
| wallet-mock helper in the ArcVault repo | absent                                          |

playwright-cli is available and was used to validate the **non-wallet** behavior
of `/app` (see `chromium-e2e.md`): the disconnected state, testnet banner,
network-guard region, responsive layout, and zero console errors. But playwright-cli
runs a bare Chromium without an injected EIP-1193 provider, so the connected
dashboard flows (which require a signing wallet) cannot be driven through the UI.

## What was verified (not browser-wallet)

- Chromium `/app` disconnected state renders correctly, 0 console errors
  (see `chromium-e2e.md`)
- The contract flows the frontend wires up were proven live against the deployed
  ArcVault in Phase 6 via `cast` (see `browser-wallet-transactions.json`) —
  approve, createChallenge, withdrawAll, and the AlreadyDepositedToday /
  NotChallengeOwner reverts. This is CLI contract execution, NOT browser-wallet
  E2E; it is recorded separately and not misrepresented here.
- The frontend decision logic (validation, tx state machine, resolveVault
  fail-closed, approval routing) is unit-tested (42/42).

## Manual browser-wallet checklist (for the user to run against the public URL)

After the Vercel deployment (see `vercel-deployment.md`), a user with an
Arc-Testnet-funded wallet runs this checklist in a real browser:

Precondition: a dedicated Arc Testnet wallet (Wallet A) funded with a small
amount of testnet USDC (e.g. ≥ 0.05 USDC). Use only testnet funds.

1. Open the public Vercel URL; confirm NO wallet prompt fires automatically.
2. Click "Connect wallet"; approve in the wallet; confirm the connected address
   is shown (shortened).
3. In the wallet, switch to a wrong network (e.g. Ethereum mainnet). Confirm the
   "Wrong network" guard appears and writes are disabled.
4. Use the frontend "Switch to Arc Testnet" action; confirm chain ID becomes
   5042002 and the guard clears.
5. Confirm the USDC balance and allowance values load and match the wallet.
6. Create one low-value goal (e.g. 0.01 USDC daily, 2 required days). Confirm:
   signature prompt → submitted → pending → confirmed → explorer link visible.
7. If approval is required, confirm it is shown as a SEPARATE transaction from
   the create pull, and the allowance updates after confirmation.
8. Attempt a second deposit on the same UTC day; confirm it reverts with
   AlreadyDepositedToday (or the wallet simulation warns).
9. Reload the page; confirm the goal/balance state is reconstructed from chain.
10. Withdraw the principal; confirm one transaction, receipt confirmed, balance
    reconciles (principal returned), activity history shows the withdrawal.
11. Negative paths: reject connection / network switch / approval / deposit /
    withdrawal in the wallet; confirm no false success, no repeated auto-prompts,
    and buttons become usable again afterward.
12. Duplicate-click guard: click an action button rapidly; confirm only ONE
    transaction is submitted.
13. Wallet B isolation: connect a second dedicated testnet wallet; confirm
    Wallet A's goals/balances are NOT shown as Wallet B's data, and Wallet B
    cannot mutate Wallet A's state.

Record the transaction hashes, wallet addresses, and before/after balances in
`browser-wallet-transactions.json` (append a `manual_run` section). Do not store
private keys or seed phrases.

## Verdict implication

Per spec Section I, a full PASS requires the real browser-wallet flow to
complete through the UI. Since the environment cannot automate it and no manual
run was performed against a public URL (no Vercel deployment exists yet), the
verdict remains **CONDITIONAL PASS**. Phase 8 is NOT authorized.
