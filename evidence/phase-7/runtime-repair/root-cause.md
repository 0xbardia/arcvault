# Phase 7 runtime repair — reproduction and root cause

Recorded before source changes on 2026-07-22.

## Baseline

- Branch: `main`
- Starting commit: `23f13353bbb36b5862b5db0bf6022bbdc407d577`
- Working tree: clean
- ArcVault runtime: Next.js 16.2.10, parent PID 336938, listener PID 336960, `0.0.0.0:3100`
- Process manager: PM2 daemon PID 1175316; persisted application name `arcvault-web`. The PM2 CLI did not return within the bounded inspection call, so process identity was independently confirmed through `/proc`, `ps`, the PM2 dump, and the listener.
- Public environment names are compiled into the Next.js build. No environment values or private variables were printed.

## Route reproduction

Real Chromium and direct HTTP requests confirmed:

| Route            | Before repair                                                | Evidence |
| ---------------- | ------------------------------------------------------------ | -------- |
| `/`              | HTTP 200; navigation exposed competing application surfaces  |
| `/app`           | HTTP 200; owned the connected wallet and live contract flows |
| `/dashboard`     | HTTP 200; showed the separate Phase 3 demo                   |
| `/design-system` | HTTP 200 and was available to normal production users        |

The browser reported no warning-level console output on the normal route pass. Arc Testnet RPC requests returned HTTP 200. HTTP success did not make the conflicting product surfaces correct.

## Wrong-network reproduction

The live source and a Chromium EIP-1193 provider harness were inspected together. The wallet/network guard exists only in rendered UI and individual flow button conditions. The final shared write boundary, `useWriteRunner.submitWrite`, calls `writeContractAsync` without a required Arc chain ID and without rechecking the current wallet chain. Its receipt watcher is also not pinned to Arc Testnet.

This creates a time-of-check/time-of-use gap: an account can change chain after a component render but before submission, or any present/future caller can invoke the shared runner without the component guard. In that state an ERC-20 approval can be requested from the active wallet network while receipt polling continues against the configured Arc client. The current code therefore cannot prove the required invariant that no write is prepared or submitted off chain 5042002.

The harness also confirmed wallet discovery and chain queries are asynchronous provider events, so a render-level boolean is not a sufficient transaction safety boundary.

## Approval and Create Goal hang reproduction

The hanging state is deterministic from the shared runner state machine:

1. `submitWrite` sets `inFlight.current = true`.
2. Once a wallet returns a hash, it creates a Promise that every flow awaits.
3. The Promise resolves for a receipt, and for receipt errors only when the error message matches `/timed out/i`.
4. Any other receipt-query error returns from the effect without resolving the Promise, clearing the pending hash, or releasing `inFlight`.
5. The button remains busy and every later submission is rejected by the in-flight guard.

This affects both USDC approval and `createChallenge` because all write flows share the same runner. A wrong-network hash makes the failure more likely because the configured Arc public client cannot find a transaction submitted elsewhere. Provider/RPC failures, replacement/dropped transactions, and non-matching timeout errors produce the same deadlock. The resolver is also installed after the pending hash state update and has no unmount cleanup, adding avoidable unresolved-Promise paths.

## Root causes

1. **Competing route ownership:** live functionality was added under `/app` without replacing the existing demo `/dashboard`.
2. **Header architecture:** the shared header is a Server Component with a static phase chip; wallet control exists only inside the live dashboard.
3. **Safety enforcement at the wrong layer:** chain checks are presentation conditions, not mandatory preconditions in the shared write function. USDC bytecode is not checked by the write gate.
4. **Receipt lifecycle deadlock:** the custom Promise is not settled for every receipt-query terminal/error path and is not cleaned up on unmount.
5. **Client ambiguity:** neither submission nor receipt waiting explicitly carries the verified Arc chain ID.

## Smallest safe correction

- Make `/dashboard` the sole owner of `LiveDashboard`; permanently redirect `/app` there.
- Remove production navigation to the design-system route and gate that route outside production.
- Put the existing wallet/network controls in the shared header.
- Centralize the complete write precondition and Arc chain ID in `useWriteRunner`, including ArcVault and USDC bytecode verification before any wallet request.
- Settle and unlock the write state machine on every receipt error, chain/account change, and unmount; pin write and receipt clients to chain 5042002.
- Keep existing flow components and read hooks; do not create another application layer or duplicate business logic.

## Repair verification

The correction was rebuilt, restarted through the existing `arcvault-web` PM2 entry only, and checked against the public URL.

- `/` returns 200 and links to `/dashboard`.
- `/dashboard` returns 200 and owns the live wallet, contract reads, create, deposit, withdrawal, balance, and activity components.
- `/app` returns a 308 permanent redirect to `/dashboard`.
- `/design-system` returns 404 in the production build and is absent from navigation.
- The shared header has exactly one wallet control. Disconnected, connecting, wrong-chain, correct-chain, rejection, account, and disconnect states remain under Wagmi’s provider lifecycle.
- A Chromium EIP-1193 harness connected first on chain 1. The page showed exactly one `Switch to Arc Testnet` action, rendered zero write actions, and emitted zero `eth_sendTransaction` calls.
- One explicit click emitted exactly one `wallet_switchEthereumChain` request for `0x4cef52` (5042002), after which the live dashboard and shortened address rendered.
- The Arc public RPC rejects concurrent calls. A shared one-request-per-second transport queue and user-initiated chunked activity loading removed the observed 429/413 cascade. Chromium then loaded the 0.015 USDC platform fee with zero console errors or failed requests.
- Approval rejection produced `Rejected in wallet`, released the busy lock, and left the approval button enabled.
- A controlled allowance response exercised `createChallenge`; wallet rejection produced a terminal rejection and left `Create goal` enabled. No real transaction was submitted by the harness.
- Receipt polling now uses the same chain-pinned public client as submission, handles replacement hashes, returns on every error, classifies timeout independently of one exact error string, and releases the in-flight lock in `finally`.

## Regression evidence

- Frontend unit tests: 43 passed, 0 failed.
- ESLint: passed with zero warnings.
- Strict TypeScript: web and shared contracts package passed.
- Next.js production build: passed; all expected routes generated.
- Foundry: 218 passed, 0 failed, 0 skipped; production Solidity was unchanged.
- Normal landing/dashboard Chromium pass: zero console errors, zero warnings, no horizontal overflow, and no failed Arc RPC requests.
- Contract/address safety tests cover chain 5042002, verified vault matching, official USDC matching, wrong-chain rejection, and missing-bytecode rejection.
- Secret review did not print or modify `.env`; no private key was introduced into frontend or evidence.

The root `pnpm check` wrapper remains blocked at its first step by pre-existing Prettier debt in historical Phase 5–7 evidence, deployment JSON, and security documentation. Those unrelated records were not rewritten. Its underlying lint, typecheck, production build, Foundry build, and Foundry test gates were run independently and passed.

## Evidence files

- Before/after screenshots were historical and removed from the public scope.
- Reproducible provider harness used during the repair; raw harness excluded from public evidence.

## Deliberate boundary

No production Solidity, deployment, private key, PM2 service other than `arcvault-web`, Phase 8, or Phase 9 work was touched. The harness proves connection, chain switching, live reads, safety gating, and rejected-write recovery without signing. A successful transaction through a real browser extension still requires a human-controlled Arc Testnet wallet and was not falsely claimed.
