# ArcVault Product Specification

Status: Phase 1 approved specification  
Product: ArcVault  
Target: MVP on Arc network  
Normative language: MUST, MUST NOT, SHOULD, and MAY are requirements terms.

## 1. Product definition

ArcVault is a self-custodial onchain saving-habit DApp. It helps a wallet owner build a daily saving habit by making fixed USDC deposits against a time-bounded challenge. It is not an investment, yield, staking, lending, escrow, banking, reward, or speculative product.

The central promise is unconditional: a challenge owner can withdraw 100% of successfully recorded principal at any time. ArcVault charges no withdrawal fee or early-exit penalty. No privileged role can transfer, seize, redirect, reduce, or block withdrawal of user principal. Network gas is paid separately to the network and is outside ArcVault's control.

“Self-custodial” means user-controlled, permissionless exit with no administrator or backend holding withdrawal authority. Deposited USDC is held by the published ArcVault smart contract, not in the user's wallet; the UI MUST say this plainly and must not imply the tokens remain in-wallet. Smart-contract and USDC issuer risks therefore remain and are disclosed.

The contract is the sole authority for financial state. The frontend is an interface to public contract functions, not a balance authority. Core use and withdrawal require no backend.

## 2. Finalized MVP decisions

### 2.1 Challenge model

| Decision | MVP rule |
|---|---|
| Concurrent challenges | One nonterminal challenge (`Active` or `Completed`) per wallet. |
| Historical challenges | Unlimited history by monotonically increasing challenge ID; queryable by ID and paginated user index. |
| Daily amount | 0.01–10,000 USDC inclusive (10,000–10,000,000,000 base units at 6 decimals). Constants, not admin-configurable. |
| Required saving days | 2–365 inclusive. |
| Completion window | `requiredDays`–730 calendar days inclusive. It may exceed required days to permit gaps. |
| First deposit | Required and collected atomically during creation. It counts as day 1. |
| Zero-principal challenge | Impossible. A challenge is not created unless fee and first principal transfer both succeed. |
| Activation | The successful creation transaction sets `Active`, `startDay`, and the first check-in. |
| Completion | The deposit that raises `completedDays` to `requiredDays` sets `Completed` immediately. No finalize transaction. |
| Expiry | Derived when an `Active` challenge has `block.timestamp >= deadline`. It is not a stored status transition. |
| Post-expiry rights | Deposits stop; full principal withdrawal remains available forever. |
| New challenge | Allowed only after the prior challenge is `Closed`. |

The fixed numerical limits are product constants for the MVP. Altering them requires a new reviewed deployment, not an admin transaction.

### 2.2 Saving day

A saving day is a deterministic UTC-aligned onchain day bucket:

`dayIndex = floor(block.timestamp / 86,400)`

Creation records `startDay = dayIndex`. A completion window of `windowDays` contains `startDay` through `startDay + windowDays - 1`, inclusive. Its exclusive deadline is:

`deadline = (startDay + windowDays) * 86,400`

A deposit is valid at `block.timestamp < deadline`. Only the timestamp of the confirmed block matters. Device time, wallet submission time, RPC receipt time, and frontend clocks never determine validity.

This is once per UTC calendar day, not rolling 24 hours. Deposits confirmed in adjacent blocks on opposite sides of midnight may count on consecutive days even if only seconds apart. A transaction submitted before midnight but confirmed after midnight belongs to the later day. The frontend MUST warn near the boundary and MUST describe confirmation time as decisive. No timestamp tolerance is added: tolerance would create overlapping or ambiguous days. Normal validator timestamp constraints are the accepted residual risk.

### 2.3 Daily deposit behavior

- `depositForToday` has no amount parameter. It pulls exactly the challenge's configured `dailyAmount`.
- Underpayment and overpayment through the function are impossible; insufficient allowance or balance reverts.
- One successful deposit is allowed per challenge per `dayIndex`.
- Missed days cannot be backfilled, caught up, or bundled. A later eligible day can still be deposited.
- Direct USDC transfers do not count, create no check-in, and create no principal credit. They are surplus tokens.
- A successful transfer MUST increase contract USDC balance by exactly `dailyAmount`; fee-on-transfer or otherwise nonconforming behavior reverts.
- Deposits after completion, expiry, or closure revert.
- Deposits revert while deposit intake is paused. Creation also reverts when either creation or deposits are paused.

### 2.4 Streak model

- `completedDays` is the count of successful valid deposit days, including creation.
- `currentStreak` is the consecutive-day run ending on `lastDepositDay`.
- The first deposit sets both current and best streak to 1.
- On a deposit at `lastDepositDay + 1`, current streak increments.
- On a deposit at any later eligible day, at least one day was missed and current streak becomes 1.
- A missed day does not require an onchain transaction and does not eagerly write zero. While displaying a still-active challenge, effective current streak is derived as zero when `currentDay > lastDepositDay + 1`; the next deposit stores 1.
- `bestStreak = max(bestStreak, newCurrentStreak)` and is historical.
- Gaps do not end a challenge. Completion depends on deposit count, not streak, while before the deadline.
- Completion preserves the active current streak. Any full withdrawal ends the challenge and stores current streak as zero; completed days and best streak remain historical.

These rules require constant work per deposit and no calendar-history iteration.

### 2.5 Completion and expiry

Completion occurs exactly when a successful deposit makes `completedDays == requiredDays`. The same transaction stores `Completed` and emits `ChallengeCompleted`. Early completion is valid and further deposits are rejected.

If the exclusive deadline arrives first, the challenge is derived as expired. `Expired` is not a separate stored status and “failed” is not used: failure language is unnecessarily punitive for a habit product. The UI displays “Window ended” and offers full withdrawal. An expired challenge cannot later complete.

### 2.6 Withdrawal

One function, `withdrawAll`, handles every full withdrawal:

- From `Completed`: closes with reason `CompletedWithdrawal`.
- From `Active` before deadline: closes with reason `EarlyExit` and ends the streak.
- From derived-expired `Active`: closes with reason `ExpiredWithdrawal`.

Only the challenge owner may call it. It transfers the entire recorded principal to that same owner; the recipient cannot be redirected. There is no amount or recipient input, fee, penalty, cooldown, partial withdrawal, or admin approval.

The function follows checks-effects-interactions and is protected against reentrancy. It sets principal to zero, reduces aggregate user liability, and marks the challenge `Closed` before calling USDC through `SafeERC20`. If transfer fails or returns false, the whole transaction reverts, restoring accounting and status. Withdrawal is user-initiated pull payment. Every pause combination leaves it callable. No privileged role can block it.

### 2.7 Fee model

ArcVault charges a challenge-creation fee. The initial target is 0.025 USDC (25,000 base units). The fee is collected atomically with the first deposit and is explicitly separate from principal. The wallet therefore authorizes `dailyAmount + creationFee`, while the challenge's principal increases only by `dailyAmount`.

Creation is preferable to withdrawal collection because the user sees the platform price before commitment, principal accounting never includes a hidden deduction, and exits remain unconditional.

- Fee token: the same official USDC token.
- Configurable range: 0–1 USDC inclusive; 1 USDC is an immutable hard cap.
- Fee snapshot: creation uses the fee value read in that transaction. Existing challenges and liabilities never change after an update.
- Zero-fee mode: supported.
- Accounting: `accruedFees` is separate from `totalUserPrincipal`.
- Solvency: `USDC balance >= totalUserPrincipal + accruedFees` after every ArcVault-controlled token movement.
- Treasury withdrawal: treasury may withdraw at most `accruedFees`, only to the configured treasury address. Accounting is reduced before transfer; failure reverts everything.
- Forced/direct supported-token transfers are surplus and are never silently relabeled as fees or principal.

The frontend MUST show platform fee and estimated network gas as separate rows before signature, refresh the fee immediately before transaction construction, and handle fee-change reverts by asking the user to review the new fee.

Required audit events are `PlatformFeeUpdated`, `TreasuryTransferStarted`, `TreasuryTransferred`, and `FeesWithdrawn`.

### 2.8 Token model

MVP supports one official native USDC contract for the selected Arc chain:

- 6 decimals are required and verified before deployment.
- The USDC address is immutable in the deployed ArcVault contract.
- The deployment manifest MUST publish chain ID, contract address, USDC address, USDC symbol/decimals, bytecode hash, and verification links.
- Arbitrary ERC-20 deposits, rebasing tokens, fee-on-transfer tokens, and callback-dependent token behavior are unsupported.
- All ERC-20 calls use `SafeERC20`; received-balance delta checks protect principal and fee accounting.
- Native-token transfers through normal `receive`/`fallback` calls revert.
- Native token forced into the contract may be recovered to treasury without affecting USDC accounting.
- Unsupported ERC-20 tokens may be recovered to treasury. The supported USDC may only be recovered up to provable surplus: `balance - totalUserPrincipal - accruedFees`.

Recovery functions MUST be non-reentrant, emit events, and revert if they would touch liabilities. They are asset hygiene, not an admin claim over user deposits.

## 3. State machine

Stored status is deliberately small:

- `None`: no challenge at this ID.
- `Active`: accepts one deposit per eligible saving day unless paused.
- `Completed`: required deposit count reached; awaits withdrawal.
- `Closed`: principal withdrawn; terminal.

Closure reason is stored only for `Closed`: `CompletedWithdrawal`, `EarlyExit`, or `ExpiredWithdrawal`. Expiry is a view over `Active`, timestamp, and deadline. Completion is stored because the final deposit already writes state and the transition is audit-significant.

| From | Condition/action | To | Function | Permitted |
|---|---|---|---|---|
| None | Valid creation plus first deposit | Active | `createChallenge` | Yes |
| Active | Final required deposit | Completed | `depositForToday` | Yes |
| Active | Owner withdraws before deadline | Closed / EarlyExit | `withdrawAll` | Yes |
| Active (expired view) | Owner withdraws | Closed / ExpiredWithdrawal | `withdrawAll` | Yes |
| Completed | Owner withdraws | Closed / CompletedWithdrawal | `withdrawAll` | Yes |
| Active | Deadline passes | Active (derived expired) | none | Derived only |
| Completed | Deposit | — | `depositForToday` | Revert |
| Closed | Any deposit/withdrawal | — | any | Revert |
| Any terminal state | Return to Active | — | any | Forbidden |

The normative expanded state model is in `docs/state-machine.md`.

## 4. Access control

| Role | Permitted | Explicitly forbidden |
|---|---|---|
| Challenge owner (user) | Create own challenge, deposit for it, withdraw all own principal, read all public data. | Operate another user's challenge; redirect withdrawal recipient; partial withdrawal. |
| Contract owner | Set fee within cap; start two-step treasury/guardian changes; pause creation/deposits; unpause after remediation; recover provable surplus or unsupported assets. | Transfer or reduce principal; withdraw accrued fees; alter challenges; force-close; block withdrawals; change immutable USDC or caps. |
| Guardian | Pause creation and deposits promptly. | Unpause; alter fee/roles; recover assets; withdraw fees or principal; force-close. |
| Treasury | Accept two-step treasury role; withdraw accrued fees to itself. | Withdraw principal/surplus beyond fees; choose arbitrary fee recipient; alter settings. |

Contract ownership uses two-step transfer and emits `OwnershipTransferStarted` and `OwnershipTransferred`. Treasury and guardian changes also require nominated-address acceptance and emit start/completion events. Zero addresses are forbidden except cancellation of a pending transfer.

Production owner, guardian, and treasury SHOULD be distinct multisigs. A timelock is not required for MVP because fee is capped, changes do not affect existing principal, and pause actions need speed. Public event monitoring and clear UI fee reads are required. A future timelock may be evaluated if governance expands.

## 5. Emergency behavior

Two independent flags exist: `creationPaused` and `depositsPaused`.

- Guardian or owner may pause either risk-increasing action.
- Owner may unpause after remediation.
- Reads, completion history, and every valid `withdrawAll` path remain operational.
- There is no pause modifier on withdrawal.
- Admin cannot force-close or rewrite a challenge.
- Emergency recovery cannot transfer supported USDC below user principal plus accrued fees.

“Emergency mode” means both flags are true; it does not mean frozen exits. The frontend prominently shows the affected action, the onchain pause event, and “Withdrawals remain available.”

## 6. Implementation-neutral data model

### 6.1 Challenge

| Field | Type concept | Location | Mutability | Purpose and validation |
|---|---|---|---|---|
| `id` | unsigned integer | Onchain, stored/index key | Immutable | Monotonic, nonzero challenge identifier. |
| `owner` | address | Onchain, stored | Immutable | Creator and sole principal recipient; nonzero. |
| `principal` | uint in USDC base units | Onchain, stored | Increase on deposits; zero on close | Exact successful deposits only; never includes fee. |
| `dailyAmount` | uint | Onchain, stored | Immutable | Within fixed min/max and exactly transferred per check-in. |
| `requiredDays` | bounded uint | Onchain, stored | Immutable | 2–365. |
| `completedDays` | bounded uint | Onchain, stored | Increment only on deposit | 1 at creation; never above required days. |
| `currentStreak` | bounded uint | Onchain, stored | Updated per deposit; zeroed on close | Consecutive run ending at last deposit while challenge remains nonterminal; effective view may be zero after a gap. |
| `bestStreak` | bounded uint | Onchain, stored | Nondecreasing | Maximum stored current streak. |
| `createdAt` | timestamp | Onchain, stored | Immutable | Confirmation block timestamp. |
| `startDay` | day index | Onchain, stored | Immutable | `floor(createdAt / 86400)`. |
| `deadline` | timestamp | Onchain, stored | Immutable | Exclusive UTC boundary after `windowDays`. |
| `lastDepositDay` | day index | Onchain, stored | Updated per deposit | Prevents duplicate daily check-ins and computes streak. |
| `status` | enum | Onchain, stored | Defined transitions only | None, Active, Completed, Closed. |
| `closureReason` | enum | Onchain, stored | Set once on close | None, CompletedWithdrawal, EarlyExit, ExpiredWithdrawal. |
| `isExpired` | boolean | Onchain, derived view | Derived | Active and current timestamp at/after deadline. |
| `effectiveCurrentStreak` | bounded uint | Onchain, derived view | Derived | Zero after an elapsed missed day; otherwise stored streak. |
| `progressPercent` | display number | Frontend derived | Derived | `completedDays / requiredDays`; never an accounting input. |
| title/purpose/icon/note | text/media reference | Frontend local only | User-editable | Never required for contract use; no personal data onchain. |

Global stored accounting includes `totalUserPrincipal`, `accruedFees`, `platformFee`, pause flags, immutable USDC/caps, role addresses and pending role addresses, next challenge ID, active challenge by wallet, and paginated challenge IDs by wallet.

### 6.2 Events

| Event | Indexed fields | Values | Emission and audit purpose |
|---|---|---|---|
| `ChallengeCreated` | challenge ID, owner | daily amount, required days, start day, deadline, first principal, fee | Once after successful atomic creation; establishes immutable terms and separated payment. |
| `DailyDepositMade` | challenge ID, owner, day index | amount, new principal, completed days, current/best streak | Exactly once per successful post-creation deposit. |
| `ChallengeCompleted` | challenge ID, owner | completed days, completion timestamp | In the final deposit transaction. |
| `ChallengeClosed` | challenge ID, owner, reason | principal withdrawn, timestamp | Once before successful external transfer (revert removes event if transfer fails). |
| `PrincipalWithdrawn` | challenge ID, owner | amount | Confirms principal payment; pairs with closure reason. |
| `CreationPauseChanged` | actor | paused | Every creation pause transition. |
| `DepositPauseChanged` | actor | paused | Every deposit pause transition. |
| `PlatformFeeUpdated` | actor | old fee, new fee | Every effective fee change. |
| `FeesWithdrawn` | treasury | amount, remaining accrued fees | Every treasury fee withdrawal. |
| `OwnershipTransferStarted` | current owner, pending owner | — | Starts two-step owner transfer. |
| `OwnershipTransferred` | previous owner, new owner | — | Completes owner transfer. |
| `TreasuryTransferStarted` / `TreasuryTransferred` | current/new treasury | — | Audits two-step treasury change. |
| `GuardianTransferStarted` / `GuardianTransferred` | current/new guardian | — | Audits two-step guardian change. |
| `AssetRecovered` | token, treasury | amount, asset class | Audits forced-native, unsupported-token, or supported-token-surplus recovery. |

Creation does not also emit `DailyDepositMade`; `ChallengeCreated` contains the first-deposit accounting, ensuring one canonical deposit event per accounting action without duplicate semantics.

## 7. Minimum external interface

No implementation code is prescribed here. Function names are provisional ABI names; semantics are normative.

### `createChallenge(dailyAmount, requiredDays, windowDays, expectedFee)` — MVP

- Caller: wallet creating its own challenge.
- Preconditions: no nonterminal challenge; creation and deposits unpaused; validated limits; allowance and balance for `dailyAmount + currentFee`; `expectedFee == currentFee`.
- State: allocate ID; store immutable terms; principal and aggregate liability increase by daily amount; accrued fees increase by fee; first check-in/streak count becomes 1; active challenge pointer set.
- Tokens: exact combined USDC amount pulled; balance delta must match.
- Events: `ChallengeCreated`; also `ChallengeCompleted` only if future limits ever permit one required day (MVP minimum 2, so not emitted).
- Reverts: invalid bounds/window, active challenge, pause, stale fee, transfer/balance-delta failure.
- Security: non-reentrant; state/event effects survive only after exact token receipt.

### `depositForToday(challengeId)` — MVP

- Caller: challenge owner.
- Preconditions: stored Active; not expired; deposits unpaused; current day differs from last deposit day; allowance/balance for exact daily amount.
- State: principal/liability/completed count increase; streak fields update; final required deposit stores Completed.
- Tokens: exact daily amount pulled and delta checked.
- Events: `DailyDepositMade`, then `ChallengeCompleted` when applicable.
- Reverts: unauthorized, wrong state, same day, expired, paused, token failure.
- Security: non-reentrant; no amount or recipient supplied.

### `withdrawAll(challengeId)` — MVP

- Caller: challenge owner.
- Preconditions: Active (including derived expired) or Completed; principal greater than zero.
- State: checks-effects-interactions; principal zero; liability reduced; Closed and closure reason stored; active pointer cleared.
- Tokens: all recorded principal transferred to owner.
- Events: `ChallengeClosed`, `PrincipalWithdrawn`.
- Reverts: unauthorized, terminal/unknown challenge, zero principal, transfer failure.
- Security: non-reentrant, pull-based, unpausable, fixed recipient, full transaction rollback on failure.

### Administrative MVP interface

| Function | Caller | Effect and constraints |
|---|---|---|
| `setPlatformFee(newFee)` | owner | Set 0–hard cap; emit old/new; no retroactive effect. |
| `pauseCreation()` / `pauseDeposits()` | owner or guardian | Set only the named flag; idempotent calls SHOULD revert. |
| `unpauseCreation()` / `unpauseDeposits()` | owner | Clear only the named flag after remediation. |
| `begin/acceptOwnershipTransfer` | current/pending owner | Two-step role transfer. |
| `begin/acceptTreasuryTransfer` | owner/pending treasury | Two-step role transfer. |
| `begin/acceptGuardianTransfer` | owner/pending guardian | Two-step role transfer. |
| `withdrawPlatformFees(amount)` | treasury | Transfer `0 < amount <= accruedFees` only to treasury. |
| `recoverUnsupportedToken(token, amount)` | owner | Reject official USDC; send token to treasury; emit. |
| `recoverSurplusUSDC(amount)` | owner | Require amount no greater than balance minus both liabilities; send to treasury. |
| `recoverForcedNative(amount)` | owner | Send forced native balance to treasury; normal native receipts remain rejected. |

Required views are `getChallenge(id)`, `activeChallengeOf(owner)`, `getUserChallengeIds(owner, cursor, limit)`, `effectiveStatus(id)`, `currentDay()`, `totalUserPrincipal()`, `accruedFees()`, fee/pause/role getters, and solvency-relevant USDC balance. Pagination has a fixed maximum page size. No unbounded array-returning view is required.

## 8. User experience requirements

### 8.1 Message and information hierarchy

Landing message: “Build a daily saving habit. Keep 100% of your deposited USDC.” Supporting trust copy MUST state that ArcVault offers no yield or returns; funds are in an open-source contract; users can exit at any time; and gas is separate.

The dashboard prioritizes:

1. User-owned withdrawable principal.
2. Today’s check-in state and primary deposit CTA.
3. Completed days versus required days and days remaining in the window.
4. Current and best streak, without shame-oriented language.
5. Exact daily amount, deadline in UTC and local display, and challenge state.
6. Persistent “Withdraw all and end challenge” access.

### 8.2 Creation flow

1. Connect wallet and verify the configured Arc chain.
2. Choose exact daily amount, required days, and completion window.
3. Review first deposit, platform fee, combined USDC transfer, and separate estimated gas.
4. Approve USDC if needed. Approval is a distinct transaction state.
5. Create challenge and first check-in atomically.

The review explicitly says the fee is not refundable because it pays for creation, while all deposited principal remains fully withdrawable.

### 8.3 Transaction state model

Every write uses: `idle → awaiting wallet → submitted → confirming → confirmed`, with branches for rejected, replaced, dropped/unknown, and reverted. A replaced transaction follows the replacement hash. A dropped transaction is not labeled failed until chain/RPC evidence supports it; offer safe resubmission after checking onchain state. Disable duplicate CTA submission while a known transaction is pending, but always reconcile against contract state after refresh.

Contract state, receipt status, and events are authoritative. Browser cache is convenience only. Never optimistically increase principal or check-in count before confirmation.

### 8.4 Required states and errors

| Condition | Required behavior |
|---|---|
| First-time/disconnected | Explain product before connect; no account wall. |
| Wrong network | Block writes, identify required Arc chain, offer wallet network switch; never silently switch. |
| Insufficient USDC | Show required principal plus fee and current balance; link to neutral acquisition guidance without promising availability. |
| Insufficient gas | Show network-token requirement separately; do not call it a platform charge. |
| Wallet rejection | Return to actionable state without alarming language or changed local balance. |
| Already deposited today | Disable deposit CTA and show next UTC eligibility plus local equivalent. |
| Completed | Celebrate restraintfully; make “Withdraw 100%” primary; no further deposit CTA. |
| Window ended | Show preserved principal and immediate full-withdrawal action; avoid “funds lost” or “failed.” |
| Paused | Explain affected actions and keep withdrawal prominent and enabled. |
| RPC/read unavailable | Do not show cached balances as current; label stale timestamp, allow alternate configured RPC, and link block explorer. |
| Revert | Translate known custom error; preserve transaction link; never expose raw internals as the only explanation. |

Early exit requires one confirmation stating exact principal returned, no platform penalty, gas separate, challenge ends permanently, and streak stops. It must not use manipulative copy. Completed and expired withdrawals confirm destination wallet and amount.

### 8.5 Mobile and accessibility

- Mobile-first single-column transaction flows; critical amount and CTA remain visible without horizontal scrolling.
- Minimum 44×44 CSS-pixel touch targets, visible keyboard focus, semantic controls, logical heading order, and screen-reader status announcements.
- Color is never the sole status cue. Amounts use tabular numerals and full token labels.
- Respect reduced motion; celebrations cannot block withdrawal or obscure balances.
- UTC rules appear in plain language, with local-time conversion as secondary convenience.
- Destructive closure confirmation is required; routine deposits are not burdened with extra confirmation beyond the wallet.

### 8.6 Transparency and recovery

A public Security & Transparency page includes verified contract/USDC addresses, chain ID, source and audit links, immutable limits, current fee/roles/pause state, known risks, no-yield statement, and a block-explorer withdrawal guide. The guide documents `withdrawAll(challengeId)` so funds remain accessible during frontend, Vercel, RPC-provider, or development-server outage.

## 9. Data authority, privacy, and deployment

Public onchain data includes wallet addresses, challenge parameters, timestamps/day indexes, deposit amounts, principal, progress/streaks, statuses, role addresses, fees, pause state, and events. Users MUST be warned that this financial activity is public and permanent.

Challenge labels, purpose, icon, and personal note remain browser-local by default. They are not included in transactions, URLs, telemetry, or shared metadata unless the user explicitly exports them. Clearing browser storage may lose them without affecting funds.

MVP requires no email/password account, cookies beyond essential local preferences, public profile, or wallet-linked analytics. Product analytics are optional and off by default; if added, they MUST avoid full wallet addresses, transaction hashes tied to sessions, fingerprinting, and cross-site tracking. Core use cannot depend on analytics consent. The frontend SHOULD use privacy-conscious RPC infrastructure and disclose that RPC providers necessarily receive query metadata; direct/custom RPC configuration is a desirable non-blocking option.

Deployment boundaries:

- Smart contract: Arc network, source verified on the chain explorer.
- Frontend: static/client-rendered DApp on Vercel, with reproducible source on GitHub.
- Backend: none required for creation, deposit, status, history, or withdrawal.
- Development server: tooling only and dispensable after deployment.
- Availability: users can read and call the verified contract through a block explorer or another compatible wallet interface.
- Published artifacts: ABI, verified source, deployment manifest, interface semantics, custom errors, event reference, role/pause state, runbook for direct withdrawal, and reproducible frontend instructions.

## 10. Implementation-independent invariants

These MUST become unit, fuzz, invariant, and integration tests in Phase 2:

1. Supported-token balance is always at least `totalUserPrincipal + accruedFees` after any successful ArcVault-controlled token movement.
2. Only a challenge owner can withdraw that challenge, and payment always goes to that owner.
3. A challenge cannot withdraw more than its successfully recorded principal.
4. A reverted transaction changes no challenge, aggregate accounting, status, or event history.
5. After full withdrawal, challenge principal is zero and cannot be withdrawn again.
6. Every pause combination preserves valid principal withdrawal.
7. Owner, guardian, and treasury actions cannot reduce user principal or aggregate liability.
8. Fee updates never alter existing challenge principal, terms, or liabilities.
9. Every successful deposit creates exactly one principal increase and one canonical deposit-accounting event.
10. `completedDays` cannot increase without exact successful token receipt.
11. A challenge cannot record two deposits for the same saving day.
12. Direct/unsupported transfers create no challenge credit or check-in.
13. Fee withdrawals cannot make the contract insolvent relative to principal and remaining fees.
14. Expiry never removes or delays withdrawal rights.
15. Closed challenges never return to Active or Completed.
16. `principal == dailyAmount * completedDays` for every non-withdrawn challenge; after closure it is zero while historical completed days remain.
17. Sum of all challenge principals equals `totalUserPrincipal`.
18. `1 <= completedDays <= requiredDays` for every created challenge.
19. `bestStreak >= storedCurrentStreak`, and neither exceeds completed days.
20. Completion can occur only on exact token receipt that raises completed days to required days.
21. The active-challenge pointer references only an Active or Completed challenge owned by that wallet and is cleared on closure.
22. Recovery of supported-token surplus cannot reduce balance below both liabilities.
23. Creation either records first principal plus fee atomically or leaves no challenge and no accounting.
24. No contract path changes the immutable supported-token address or immutable fee/parameter caps.

## 11. Assumptions and deployment prerequisites

- Arc provides EVM-compatible execution, deterministic `block.timestamp`, an official native USDC deployment, a usable explorer, and standard transaction finality indicators.
- Official chain ID and USDC address are deliberately not hard-coded in this product document. They MUST be independently verified from authoritative Arc/Circle sources immediately before deployment and recorded in the deployment manifest.
- USDC continues to behave as a non-rebasing, non-fee-on-transfer token with 6 decimals on the target chain. Phase 2 tests still enforce exact balance deltas.
- The initial platform fee is 0.025 USDC unless the deployer intentionally chooses zero or another value within the cap and publishes it before launch.

No assumption gives an administrator access to principal. If the official token or target network cannot satisfy these prerequisites, deployment is blocked rather than silently broadening token support.
