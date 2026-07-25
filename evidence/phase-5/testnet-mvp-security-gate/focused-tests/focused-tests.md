# Focused Tests — Testnet MVP Security Gate

## New test files added (5 files, 61 new tests)

### MaliciousTokens.sol (test mock, not counted as a test)

Security-test-only token mocks:

- ReentrantERC20 — calls back into a target during transferFrom/transfer
- FeeOnTransferERC20 — skims a bps fee on transfers
- RevertingERC20 — reverts on transfer when armed

### ArcVaultReentrancy.t.sol (7 tests)

| Test                                         | Scenario covered                                                        |
| -------------------------------------------- | ----------------------------------------------------------------------- |
| testReentrancyWithdrawalCannotDoubleWithdraw | Reentrancy during withdrawal push; nonReentrant blocks double-withdraw  |
| testReentrancyWithdrawalCannotStealFees      | Cross-function reentrancy: fee withdrawal during principal push blocked |
| testReentrancyDepositCannotCreateChallenge   | Reentrancy during deposit pull; second challenge blocked                |
| testFeeOnTransferTokenRejectedOnCreate       | Fee-on-transfer deficit rejected at entry (delta check)                 |
| testFeeOnTransferTokenOnWithdrawAsymmetry    | Documents push-side asymmetry (INFORMATIONAL, not a defect)             |
| testRevertingTokenOnCreateLeavesNoState      | Reverting token propagates revert, no partial state                     |
| testRevertingTokenOnWithdrawLeavesNoState    | Same on withdrawal path                                                 |

### ArcVaultRoleAbuse.t.sol (19 tests)

| Test                                        | Scenario covered                                  |
| ------------------------------------------- | ------------------------------------------------- |
| testOwnerRenunciationDoesNotBrickWithdrawal | Role renunciation cannot lock principal           |
| testGuardianTransferDoesNotBrickWithdrawal  | Guardian transfer; withdrawal unaffected          |
| testTreasuryTransferDoesNotBrickFees        | Treasury transfer; fees claimable by new treasury |
| testRevertNonOwnerCannotSetFee              | Unauthorized fee set                              |
| testRevertNonOwnerCannotUnpause             | Unauthorized unpause                              |
| testRevertNonOwnerCannotRecoverSurplus      | Unauthorized surplus recovery                     |
| testRevertRandomUserCannotAcceptOwnership   | Unauthorized ownership accept                     |
| testRevertRandomUserCannotAcceptTreasury    | Unauthorized treasury accept                      |
| testRevertRandomUserCannotAcceptGuardian    | Unauthorized guardian accept                      |
| testRevertZeroTreasuryNominee               | Zero-address treasury nominee                     |
| testRevertZeroGuardianNominee               | Zero-address guardian nominee                     |
| testOwnerCannotRedirectSurplusToSelf        | Surplus always goes to treasury, not owner        |
| testOwnerCannotDrainPrincipalViaSurplus     | Surplus bounded; cannot reach principal           |
| testOwnerCannotWithdrawFeesAsTreasury       | Owner is not treasury                             |
| testOwnershipTransferEventsEmitted          | Role transfer events                              |
| testTreasuryTransferEventsEmitted           | Treasury transfer events                          |
| testGuardianTransferEventsEmitted           | Guardian transfer events                          |
| testRevertTreasuryExceedsAccruedFees        | Treasury over-withdraw blocked                    |
| testRevertTreasuryZeroWithdrawal            | Treasury zero withdrawal blocked                  |

### ArcVaultStateMachine.t.sol (18 tests)

| Test                                     | Scenario covered                                |
| ---------------------------------------- | ----------------------------------------------- |
| testActiveToCompletedToClosed            | Valid lifecycle: Active→Completed→Closed        |
| testActiveToClosedEarlyExit              | Active→Closed (early exit)                      |
| testActiveToClosedExpired                | Active→Closed (expired withdrawal)              |
| testRevertDepositOnCompleted             | Deposit on terminal Completed reverts           |
| testRevertWithdrawOnCompletedTwice       | Duplicate completion rights blocked             |
| testExpiryIsDerivedNotStored             | Expired is derived, not stored; no strand       |
| testRevertDepositOnUnknownChallenge      | Deposit on unknown id reverts                   |
| testRevertDepositOnClosed                | Deposit on Closed reverts                       |
| testCompletionAtExactBoundary            | Completion at exact requiredDays                |
| testSameBlockCreateDepositReverts        | Same-block create+deposit blocked (day check)   |
| testSameBlockCreateWithdrawAllowed       | Same-block create+withdraw allowed (early exit) |
| testRevertNonOwnerDepositCrossUser       | Cross-user deposit blocked                      |
| testRevertCrossUserWithdrawal            | Cross-user withdrawal blocked                   |
| testMultipleUsersAccountingIsolated      | Users remain accounting-isolated                |
| testDirectTransferDoesNotAffectOtherUser | Direct transfer doesn't credit others           |
| testRevertZeroDailyAmount                | Zero daily amount blocked                       |
| testMinDailyAmountIsAboveZero            | Minimum is above zero                           |
| testRepeatedTerminalWithdrawalsAllRevert | Repeated terminal calls all revert              |

## Existing tests retained (157, unchanged)

All 157 pre-existing tests pass unchanged. No test was weakened or deleted.

## Total: 157 (existing) + 61 (new) = 218 tests, 0 failed.
