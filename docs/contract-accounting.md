# ArcVault Contract Accounting

Status: Phase 4 — Smart Contract Core. **Not deployed. Not audited. Not production-ready.**

This document specifies the accounting model, invariants, and the exact ordering that
guarantees solvency after every ArcVault-controlled token movement.

## Two liability counters

```
uint256 public totalUserPrincipal;   // sum of all non-withdrawn challenge principals
uint256 public accruedFees;          // unwithdrawn platform creation fees
```

These are independent. Principal never includes fee. Fee never includes principal. A fee
update affects only future creations; it does not retroactively change any existing
challenge's accounting.

## Solvency invariant

After every successful ArcVault-controlled token movement:

```
supportedToken.balanceOf(address(this)) >= totalUserPrincipal + accruedFees
```

This is enforced by construction, not by a runtime check:

- **Creation** increments both `totalUserPrincipal` (by `dailyAmount`) and `accruedFees`
  (by `fee`) _before_ the token pull, then `_pullExact` verifies the balance grew by
  exactly `dailyAmount + fee`. A failed or short pull reverts everything.
- **Deposit** increments `totalUserPrincipal` before the pull, then delta-checks.
- **Withdrawal** zeroes the challenge principal and decrements `totalUserPrincipal`
  _before_ the push, then `_pushExact` verifies the balance fell by exactly the amount.
- **Fee withdrawal** decrements `accruedFees` _before_ the push, so the invariant holds
  even mid-transaction.

A failed transfer at any point reverts the entire transaction (CEI + SafeERC20 +
delta check), restoring all counters.

## Balance-delta checks

```
_pullExact(from, amount):
    balBefore = balanceOf(this)
    safeTransferFrom(from, this, amount)
    require(balanceOf(this) - balBefore == amount)   // else TransferDeltaMismatch

_pushExact(to, amount):
    balBefore = balanceOf(this)
    safeTransfer(to, amount)
    require(balBefore - balanceOf(this) == amount)   // else TransferDeltaMismatch
```

This rejects fee-on-transfer tokens, rebasing drift, and any nonconforming return/revert
behavior. Only exact receipts and exact sends are accepted.

## Per-challenge principal

```
Challenge.principal == dailyAmount * completedDays   (for any non-withdrawn challenge)
Challenge.principal == 0                              (after withdrawal/Closed)
```

`completedDays` increments exactly once per successful deposit (creation counts as day 1)
and never exceeds `requiredDays`. `principal` increases by exactly `dailyAmount` on each
accepted deposit and is zeroed atomically on withdrawal.

## Aggregate liability

```
sum of all Challenge.principal (non-Closed) == totalUserPrincipal
```

Every deposit adds `dailyAmount` to both a challenge's `principal` and
`totalUserPrincipal`. Every withdrawal subtracts exactly the withdrawn principal from
`totalUserPrincipal`. There is no other path that mutates `totalUserPrincipal`.

## Direct transfers are surplus, never credit

A direct USDC transfer to the contract (bypassing `depositForToday`/`createChallenge`)
does not update any challenge, `completedDays`, `currentStreak`, or
`totalUserPrincipal`. It increases only the recoverable surplus:

```
surplus = supportedToken.balanceOf(this) - totalUserPrincipal - accruedFees
```

`recoverSurplusUSDC` may transfer at most `surplus` to treasury and reverts
(`InsufficientSurplus`) if it would dip into either liability. The official USDC token is
explicitly rejected from `recoverUnsupportedToken`.

## Fee accounting lifecycle

1. **Creation**: `accruedFees += currentFee` (the fee read in that transaction); the same
   transaction pulls `dailyAmount + fee` from the user.
2. **Fee update** (`setPlatformFee`): changes `platformFee` for _future_ creations only.
   No existing challenge or liability changes.
3. **Treasury withdrawal** (`withdrawPlatformFees`): `accruedFees -= amount` before the
   push; `amount <= accruedFees` enforced; reverts `InsufficientAccruedFees` otherwise.
   Principal is untouched.

A fee can never make the contract insolvent because it is always backed by tokens received
in the same creation transaction, and treasury can withdraw only up to the accrued amount.

## Terminal-state accounting

Once `Closed`, a challenge has `principal == 0` and `currentStreak == 0`. Historical
fields (`completedDays`, `bestStreak`, `dailyAmount`, `requiredDays`, closure reason)
remain queryable forever. A Closed challenge can never reactivate, and `withdrawAll` on it
reverts (`ChallengeClosed`). Double withdrawal is therefore impossible.

## Recovery accounting

| Recovery                  | Bound                                        | Liability effect             |
| ------------------------- | -------------------------------------------- | ---------------------------- |
| `recoverUnsupportedToken` | `balanceOf(token)`                           | None (token ≠ USDC)          |
| `recoverSurplusUSDC`      | `balance - totalUserPrincipal - accruedFees` | None (surplus only)          |
| `recoverForcedNative`     | `address(this).balance`                      | None (native, no USDC state) |

All recovery functions reduce only what is provably in excess of both liabilities.
