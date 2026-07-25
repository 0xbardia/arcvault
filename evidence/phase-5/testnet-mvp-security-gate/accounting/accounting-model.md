# Accounting Model — Testnet MVP Security Gate

## Accounting variables (contract state)

| Variable                       | Type    | Slot     | Meaning                                       | Liability?                      |
| ------------------------------ | ------- | -------- | --------------------------------------------- | ------------------------------- |
| totalUserPrincipal             | uint256 | 7        | Sum of all non-withdrawn challenge principals | YES (to users)                  |
| accruedFees                    | uint256 | 8        | Accrued but unwithdrawn platform fees         | YES (to treasury)               |
| platformFee                    | uint256 | 6        | Current per-creation fee (bounded by MAX_FEE) | — (rate, not balance)           |
| challenges[id].principal       | uint128 | mapping  | Per-challenge withdrawable principal          | component of totalUserPrincipal |
| supportedToken.balanceOf(this) | —       | external | Actual held USDC                              | asset backing liabilities       |

## Accounting table

| Item                           | Counter                                    | Increases on                                                    | Decreases on                                                                   |
| ------------------------------ | ------------------------------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Contract token balance         | supportedToken.balanceOf(this)             | deposits (+principal), fees (+fee), direct transfers (+surplus) | withdrawals (-principal), fee withdrawals (-fees), surplus recovery (-surplus) |
| Total user principal liability | totalUserPrincipal                         | createChallenge (+dailyAmount), depositForToday (+amount)       | withdrawAll (-amount)                                                          |
| Total fee liability            | accruedFees                                | createChallenge (+platformFee)                                  | withdrawPlatformFees (-amount)                                                 |
| Surplus (derived)              | balance - totalUserPrincipal - accruedFees | direct transfers, rounding                                      | surplus recovery                                                               |
| Withdrawn principal            | — (not stored; observed via balance delta) | —                                                               | —                                                                              |
| Withdrawn fees                 | — (observed via treasury balance)          | —                                                               | —                                                                              |

## Accounting basis

The contract uses the **requested transfer amount** as the accounting unit, NOT the actual
received amount or balanceOf. Specifically:

- `_pullExact(from, amount)`: transfers `amount` via safeTransferFrom, then asserts
  `balanceOf(this)` grew by exactly `amount`. If a fee-on-transfer token delivers less,
  TransferDeltaMismatch reverts. Principal is credited as `amount`, not the received amount.
- `_pushExact(to, amount)`: transfers `amount` via safeTransfer, then asserts `balanceOf(this)`
  fell by exactly `amount`. The recipient receives `amount` from a standard token.
- `totalUserPrincipal` and `accruedFees` are ledger values maintained by the contract, not
  derived from balanceOf at runtime. balanceOf is used only for solvency checks
  (contractAccounting view, recoverSurplusUSDC bound).

This is the correct model: liabilities are exact ledger values, and the delta-checks enforce
that the actual token movements match the ledger exactly at entry (deposit) and exit
(withdrawal). No reliance on balanceOf for accounting correctness — only for defense.

## Solvency invariant

After every ArcVault-controlled token movement:

    supportedToken.balanceOf(this) >= totalUserPrincipal + accruedFees

Proof by case analysis:

- **createChallenge**: balance += (dailyAmount + fee); totalUserPrincipal += dailyAmount;
  accruedFees += fee. Delta: balance gain == liability gain. Invariant preserved.
- **depositForToday**: balance += amount; totalUserPrincipal += amount. Delta equal. Preserved.
- **withdrawAll**: balance -= amount (pushed out); totalUserPrincipal -= amount. Delta equal.
  Preserved.
- **withdrawPlatformFees**: balance -= amount; accruedFees -= amount. Delta equal. Preserved.
- **recoverSurplusUSDC**: bounded by surplus = balance - totalUserPrincipal - accruedFees;
  can only remove the excess. Liabilities untouched. Preserved.
- **Direct transfer (uncontrolled)**: balance increases but neither liability changes;
  creates surplus. Preserved (balance > liabilities).

The invariant is verified by invariant_ContractAlwaysSolvent (128 runs, depth 32) and by
multiple unit tests (testTokenBalanceMatchesPrincipalPlusFees, testContractAccountingSolvency,
testTreasuryWithdrawalPreservesSolvency).

## Security properties (all verified)

1. **A user cannot withdraw more principal than entitled.** withdrawAll transfers exactly
   c.principal (the full ledger entry). No partial or over-withdrawal path exists. The
   amount is not caller-controlled. (testFuzz_WithdrawReturnsExactDepositedPrincipal, 1000 runs)

2. **A user cannot withdraw twice.** After withdrawAll, status == Closed and principal == 0.
   Second call reverts ChallengeClosed. (testRevertDoubleWithdrawal,
   testFuzz_DoubleWithdrawalAlwaysReverts, testRepeatedTerminalWithdrawalsAllRevert)

3. **A user cannot withdraw another user's principal.** withdrawAll requires
   c.owner == msg.sender. (testRevertCrossUserWithdrawal, testRevertNonOwnerWithdrawal,
   testRevertOwnerCannotWithdrawUserPrincipal, testRevertTreasuryCannotWithdrawUserPrincipal,
   testRevertGuardianCannotWithdrawUserPrincipal)

4. **Principal cannot be incorrectly classified as fees.** Principal and fees use separate
   counters (totalUserPrincipal vs accruedFees). No code path moves value between them.
   (testPrincipalLiabilityEqualsSumOfChallenges, invariant_FeesIsolatedFromPrincipal)

5. **Fees cannot be incorrectly classified as principal.** Same separation. Fee withdrawal
   only reduces accruedFees; never touches totalUserPrincipal.
   (testTreasuryWithdrawalCannotTouchPrincipal, testEarlyWithdrawalNoProtocolFee)

6. **Owner, guardian, treasury cannot seize user principal.** No role is a challenge owner
   unless they created the challenge. recoverSurplusUSDC is bounded by surplus and cannot dip
   into liabilities. (testOwnerCannotDrainPrincipalViaSurplus,
   testSurplusRecoveryCannotTouchLiabilities, + access control suite)

7. **State deletion/completion cannot leave stale withdrawable balances.** withdrawAll zeros
   principal and sets status Closed atomically. Completed challenges have non-zero principal
   until withdrawn (no stale state). (testChallengeCannotReturnToActive,
   testRevertWithdrawOnCompletedTwice)

8. **Contract liabilities do not exceed supported assets.** Solvency invariant holds after
   every operation. (invariant_ContractAlwaysSolvent, invariant_BalanceCoversAllPrincipal)

9. **A failed token transfer cannot leave accounting partially updated.** CEI + checked
   arithmetic: all effects are applied before the external call; if the transfer reverts, the
   whole tx reverts. Delta checks enforce exact movement. (testRevertingTokenOnCreateLeavesNoState,
   testRevertingTokenOnWithdrawLeavesNoState, testRevertTransferFailureLeavesNoState,
   testRevertedDepositChangesNoAccounting)

10. **Direct token transfers do not create false user liabilities.** Direct transfers increase
    balance but not totalUserPrincipal or any challenge.principal. They create only surplus.
    (testDirectTransferDoesNotCreatePrincipal, testDirectTransferDoesNotIncrementCompletedDays,
    testDirectTransferDoesNotAffectOtherUser)

## No accounting ambiguity affecting principal safety

Every principal-moving path is deterministic and ledger-based. The only external dependency
is the token's transfer behavior, which is guarded by delta checks at entry and exit. There
is no balanceOf-derived accounting that could be manipulated by direct transfers.
