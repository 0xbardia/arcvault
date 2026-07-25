# ArcVault Contract Interface

Status: Phase 4 — Smart Contract Core. **Not deployed. Not audited. Not production-ready.**

The authoritative ABI is generated from the compiled contract via
`pnpm contracts:artifacts` and exported by `packages/contracts`. This document is the
human-readable reference. Public state variables expose auto-generated getters and are
included below for completeness.

## Immutable constants

| Constant            | Value                        | Purpose                       |
| ------------------- | ---------------------------- | ----------------------------- |
| `MIN_DAILY_AMOUNT`  | 10,000 (0.01 USDC)           | Minimum daily deposit         |
| `MAX_DAILY_AMOUNT`  | 10,000,000,000 (10,000 USDC) | Maximum daily deposit         |
| `MIN_REQUIRED_DAYS` | 2                            | Minimum saving-day count      |
| `MAX_REQUIRED_DAYS` | 365                          | Maximum saving-day count      |
| `MAX_WINDOW_DAYS`   | 730                          | Maximum completion window     |
| `MAX_FEE`           | 1,000,000 (1 USDC)           | Hard cap on platform fee      |
| `MAX_PAGE_SIZE`     | 100                          | Maximum IDs returned per page |

These are product constants (spec §2.1, §2.7). Altering them requires a new reviewed
deployment, never an admin transaction.

## Constructor

```solidity
constructor(
    address supportedToken_,  // official USDC (non-zero)
    address owner_,           // contract admin (non-zero, distinct)
    address guardian_,        // pause-only role (non-zero, distinct)
    address treasury_,        // fee recipient (non-zero, distinct)
    uint256 initialFee        // initial fee, <= MAX_FEE
)
```

Rejects zero addresses, identical role addresses, and fees above the cap.

## Core lifecycle functions

### `createChallenge(dailyAmount, requiredDays, windowDays, expectedFee) → challengeId`

Atomically creates a challenge and collects the first daily deposit plus the platform fee.
Sets `Active`, `startDay`, `completedDays = 1`, streaks = 1. Reverts on: invalid bounds,
existing nonterminal challenge, creation/deposit pause, `expectedFee != platformFee`
(slippage guard), or any token transfer/delta failure.

### `depositForToday(challengeId)`

Deposits exactly the configured `dailyAmount` for the current UTC day. One credit per
challenge per day. Final required deposit completes the challenge automatically
(`Completed` + `ChallengeCompleted` event). Reverts on: non-owner, wrong state, same-day
duplicate, expiry, deposit pause, or token failure.

### `withdrawAll(challengeId)`

Withdraws 100% of recorded principal to the challenge owner (fixed recipient, cannot be
redirected). Sets `Closed` with the correct closure reason (`EarlyExit`,
`CompletedWithdrawal`, or `ExpiredWithdrawal`). Callable under every pause combination.
Reverts on: non-owner, unknown/closed challenge, zero principal, or transfer failure.

## Fee and pause governance

| Function                 | Caller            | Effect                                    |
| ------------------------ | ----------------- | ----------------------------------------- |
| `setPlatformFee(newFee)` | owner             | Set fee within `MAX_FEE`; emits old/new   |
| `pauseCreation()`        | owner or guardian | Block new challenge creation              |
| `pauseDeposits()`        | owner or guardian | Block new deposits (also blocks creation) |
| `unpauseCreation()`      | owner only        | Clear creation pause                      |
| `unpauseDeposits()`      | owner only        | Clear deposit pause                       |

Idempotent pause calls revert (`AlreadyPaused` / `NotPaused`). Guardian cannot unpause.

## Two-step role transfers

Each role has `begin<Role>Transfer(newAddr)` (owner only) and `accept<Role>()` (pending
role only). The nominee gains no authority until acceptance. Zero addresses are rejected.
Events: `OwnershipTransferStarted`/`Transferred`,
`TreasuryTransferStarted`/`Transferred`, `GuardianTransferStarted`/`Transferred`.

## Treasury and recovery

| Function                                 | Caller   | Effect                                                                   |
| ---------------------------------------- | -------- | ------------------------------------------------------------------------ |
| `withdrawPlatformFees(amount)`           | treasury | Withdraw `0 < amount <= accruedFees` to treasury                         |
| `recoverUnsupportedToken(token, amount)` | owner    | Recover non-USDC ERC-20 to treasury                                      |
| `recoverSurplusUSDC(amount)`             | owner    | Recover provable USDC surplus (`balance - principal - fees`) to treasury |
| `recoverForcedNative(amount)`            | owner    | Recover forced native balance to treasury                                |

Recovery functions are non-reentrant, emit `AssetRecovered`, and can never reduce either
liability. Official USDC is rejected from the unsupported-token path (use surplus instead).

## Views

| Function                                   | Returns                                                             |
| ------------------------------------------ | ------------------------------------------------------------------- |
| `getChallenge(id)`                         | Full `Challenge` struct                                             |
| `effectiveStatus(id)`                      | `None`/`Active`/`Expired`/`Completed`/`Closed` (Expired is derived) |
| `effectiveCurrentStreak(id)`               | Stored streak, or 0 if a day was missed (derived, no eager write)   |
| `currentDay()`                             | `block.timestamp / 1 days`                                          |
| `activeChallengeOf(user)`                  | Active/Completed challenge id (0 = none)                            |
| `getUserChallengeIds(user, cursor, limit)` | Paginated history + next cursor (capped at `MAX_PAGE_SIZE`)         |
| `userChallengeCount(user)`                 | Total challenges ever created by user                               |
| `contractAccounting()`                     | `(tokenBalance, totalUserPrincipal, accruedFees)`                   |

No view returns an unbounded array. Pagination is cursor-based with a hard page-size cap.

## Events

| Event                                                     | Audit purpose                                       |
| --------------------------------------------------------- | --------------------------------------------------- |
| `ChallengeCreated`                                        | Immutable terms + first principal + fee at creation |
| `DailyDepositMade`                                        | Exactly one per successful post-creation deposit    |
| `ChallengeCompleted`                                      | Final deposit reaching required count               |
| `ChallengeClosed`                                         | Closure reason + amount, before transfer            |
| `PrincipalWithdrawn`                                      | Confirms principal payment                          |
| `CreationPauseChanged` / `DepositPauseChanged`            | Every pause transition                              |
| `PlatformFeeUpdated`                                      | Old + new fee                                       |
| `FeesWithdrawn`                                           | Treasury withdrawal + remaining accrued             |
| `Ownership/Treasury/Guardian TransferStarted/Transferred` | Two-step role changes                               |
| `AssetRecovered`                                          | Recovery (token, treasury, amount, asset class)     |

## Native token handling

`receive()` and `fallback()` revert `NativeTokenNotAccepted`. Forced native (via
selfdestruct) bypasses this and is recoverable to treasury via `recoverForcedNative`
without affecting USDC accounting.
