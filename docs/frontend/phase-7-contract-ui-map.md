# Phase 7 — Contract → UI map

This document maps each ArcVault contract function, event, and struct field to
the frontend user journey that consumes it. It is the authoritative reference for
what the UI may display and which onchain operations it may invoke.

## Source of truth

- ABI: `packages/contracts/src/abi/ArcVault.json` — generated deterministically from
  `contracts/out/ArcVault.sol/ArcVault.json` via `pnpm contracts:artifacts`.
- Deployment: `packages/contracts/src/index.ts` `arcVaultDeployments[5042002]`,
  populated from the Phase 6 verified deployment
  (`deployments/arc-testnet/deployment.json`).
- Active address: resolved at runtime via `apps/web/src/lib/contracts.ts`
  `resolveVault()` (fail-closed if config/registry disagree).

The frontend does NOT hand-edit the ABI and does NOT hardcode the address in any
component — both come from the registry/ABI above.

## Chain / token facts (verified live on Arc Testnet)

| Fact                              | Value                                                   |
| --------------------------------- | ------------------------------------------------------- |
| Chain ID                          | 5042002                                                 |
| ArcVault address                  | `0x653921b0d95B7675f815cB38Bb14F0bCB21506b1`            |
| USDC address                      | `0x3600000000000000000000000000000000000000`            |
| USDC decimals (ERC-20 accounting) | 6                                                       |
| Native gas token                  | USDC, 18 decimals (gas is paid in USDC)                 |
| Platform fee                      | 15000 base = 0.015 USDC (read live via `platformFee()`) |

## Read functions → UI

| Function                                  | Returns                   | UI use                                                |
| ----------------------------------------- | ------------------------- | ----------------------------------------------------- |
| `platformFee()`                           | uint256                   | Create-goal fee disclosure; deposit summary           |
| `creationPaused()`                        | bool                      | Disable "Create goal" when true; show reason          |
| `depositsPaused()`                        | bool                      | Disable deposit when true; show reason                |
| `activeChallengeOf(user)`                 | uint256                   | The user's single active challenge id (0 = none)      |
| `userChallengeCount(user)`                | uint256                   | Activity history count                                |
| `getChallenge(id)`                        | Challenge tuple           | Goal detail: amounts, progress, status, deadlines     |
| `contractAccounting()`                    | (uint256,uint256,uint256) | Global health (tokenBal, totalPrincipal, accruedFees) |
| `nextChallengeId()`                       | uint256                   | Sanity / next id display                              |
| `currentDay()`                            | uint64                    | Deposit-day indicator                                 |
| `MIN_DAILY_AMOUNT` / `MAX_DAILY_AMOUNT`   | uint256                   | Create-goal input bounds                              |
| `MIN_REQUIRED_DAYS` / `MAX_REQUIRED_DAYS` | uint32                    | Create-goal input bounds                              |
| `MAX_FEE`                                 | uint256                   | Fee-cap display                                       |

USDC ERC-20 reads (standard `balanceOf`, `allowance`):

- `balanceOf(user)` → wallet USDC balance display
- `allowance(user, vault)` → approval-required decisioning

## Write functions → UI flows

| Function          | Signature                                                                             | UI flow       | Notes                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `createChallenge` | `(uint256 dailyAmount, uint256 requiredDays, uint32 windowDays, uint256 expectedFee)` | Create goal   | Pulls `dailyAmount + expectedFee` USDC via transferFrom (needs allowance). One active challenge per user (`activeChallengeOf`). |
| `depositForToday` | `(uint256 challengeId)`                                                               | Deposit       | Pulls exactly `dailyAmount`. One credit per UTC day. Auto-completes when `completedDays == requiredDays`.                       |
| `withdrawAll`     | `(uint256 challengeId)`                                                               | Withdraw      | Returns 100% of recorded principal to the owner. Available under every pause combination. Closes the challenge.                 |
| `approve` (USDC)  | `(address spender, uint256 amount)`                                                   | Approval gate | Exact or scoped amount, spender = ArcVault. Separate confirmed tx before create/deposit.                                        |

Role-only functions (`setPlatformFee`, `pauseCreation`, `pauseDeposits`,
`withdrawPlatformFees`, `recover*`, role transfers) are NOT exposed in the MVP
UI — they are owner/guardian/treasury operations out of scope for a user-facing
saving-habit app.

## Challenge struct fields → UI

`getChallenge(id)` returns (tuple order matters):

| Field            | Type       | UI meaning                                                  |
| ---------------- | ---------- | ----------------------------------------------------------- |
| `owner`          | address    | Who owns the challenge (must equal connected wallet to act) |
| `dailyAmount`    | uint96     | Per-day deposit amount (base units)                         |
| `principal`      | uint128    | Recorded principal deposited so far                         |
| `startDay`       | uint64     | Day index (UTC) of first deposit / creation                 |
| `lastDepositDay` | uint64     | Day index of the most recent deposit                        |
| `requiredDays`   | uint32     | Target number of deposits to complete                       |
| `completedDays`  | uint32     | Deposits made so far                                        |
| `currentStreak`  | uint32     | Consecutive-day streak                                      |
| `bestStreak`     | uint32     | Best streak achieved                                        |
| `createdAt`      | uint64     | Unix timestamp of creation                                  |
| `deadline`       | uint64     | Unix timestamp by which all deposits must land              |
| `status`         | uint8 enum | None/Active/Completed/Closed                                |
| `closureReason`  | uint8 enum | None/CompletedWithdrawal/EarlyExit/ExpiredWithdrawal        |

Derived UI values:

- target amount = `dailyAmount * requiredDays`
- remaining amount = `dailyAmount * (requiredDays - completedDays)`
- progress % = `completedDays / requiredDays * 100`
- withdrawable = `principal` (only the owner, on Active/Completed)
- windowDays = derivable from `(deadline - createdAt) / DAY` (also in ChallengeCreated event)

## Events → Activity history

Activity is reconstructed from contract events filtered to the connected user.

| Event                                                                                                         | Topics            | UI row               |
| ------------------------------------------------------------------------------------------------------------- | ----------------- | -------------------- |
| `ChallengeCreated(id, owner, dailyAmount, requiredDays, windowDays, startDay, deadline, firstPrincipal, fee)` | id, owner indexed | "Goal created"       |
| `DailyDepositMade(id, owner, dayIndex, amount, newPrincipal, completedDays, currentStreak, bestStreak)`       | id, owner indexed | "Deposit"            |
| `ChallengeCompleted(id, owner, completedDays, completionTimestamp)`                                           | id, owner indexed | "Goal completed"     |
| `ChallengeClosed(id, owner, reason, principalWithdrawn, timestamp)`                                           | id, owner indexed | "Withdrawal"         |
| `PrincipalWithdrawn(id, owner, amount)`                                                                       | id, owner indexed | "Principal returned" |

**MVP limitation (J.8):** event scanning uses a bounded recent block window
(from the deployment block forward) with manual refresh. A centralized indexer
is not part of this project. See `evidence/phase-7/known-limitations.md`.

## Write-gate (fail-closed) preconditions

Every write button must be disabled unless ALL hold:

1. wallet connected (`useAccount().isConnected`)
2. active chain = 5042002 (`useChainId() === arcConfig.chainId`)
3. `resolveVault().ok === true` (config valid + registry match)
4. deployed bytecode confirmed at the resolved address (checked once at startup)
5. required allowance already confirmed (for create/deposit) OR the user is
   explicitly in the approval step

This is enforced in `useWriteRunner` + the per-flow components; no write can be
constructed when these fail.
