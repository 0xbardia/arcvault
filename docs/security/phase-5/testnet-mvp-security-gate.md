# Phase 5 — Testnet MVP Security Gate Report

## 1. Executive Summary

This report documents a focused, practical security gate for the ArcVault Testnet MVP
release. The objective was to determine whether the existing ArcVault contract is reasonably
safe for Arc Testnet deployment, public testnet interaction, wallet-connected frontend
testing, Builder demo usage, and test-token deposits and withdrawals.

The gate combined a full manual review of every production Solidity file with 218 Foundry
tests (157 existing + 61 newly added focused security tests), 11 fuzz properties at 1,000
runs each, and 6 invariant properties at 128 runs / depth 32. A 40-scenario attack matrix
was executed. No Critical, High, Medium, or Low finding was discovered. One INFORMATIONAL
observation (fee-on-transfer push-side asymmetry) was documented and accepted as a
testnet-only limitation.

Production Solidity source was NOT modified. The contract is safe for Arc Testnet deployment
and Builder demo usage under the approved product model.

## 2. Scope

Full existing test regression, principal accounting, fee isolation, solvency, withdrawal
safety, double-withdrawal protection, cross-user isolation, reentrancy, pause behavior,
owner/guardian/treasury abuse, state-machine integrity, deadline and timestamp boundaries,
token-transfer failure behavior, direct token-transfer behavior, event correctness, ABI
stability, storage-layout stability, and build/contract-size verification.

Out of scope: formal verification, Certora, symbolic execution, mutation testing, exhaustive
economic modeling, mainnet readiness certification, independent third-party audit, UI/browser
testing, testnet deployment.

## 3. Testnet-Only Limitation

This security gate validates the contract for Arc Testnet deployment and test-token
interaction only. It does NOT certify mainnet readiness. The test environment uses a MockUSDC
token (6 decimals, no fees) as a stand-in for official USDC. Testnet USDC may behave
differently from mainnet USDC. All findings are scoped to the testnet MVP threat model.

## 4. Explicit Statement

This is a Testnet MVP Security Review, not an independent production audit.

## 5. Starting Commit

`cc4285850ee181936c9fe586c2e07bff2e04c531`
Baseline anchor: `926765538297846b386e76cdf3a91a488031a76e`

## 6. Ending Commit

Produced by this gate (test additions + config + evidence only; no production source change).

## 7. Baseline Hash Verification

All 5 production Solidity source files re-hashed and match the Part 1 baseline exactly:

- ArcVault.sol: 8d6dbc0c53f9b51502b1f238daa141a7cddc94eb646f1e2332c30a5562d16ddc
- ArcVaultTypes.sol: 19bdfca07d9a4c2055004acb364300baff83585436d94fd06bdc5358c820d55
- ArcVaultErrors.sol: 25f73a539122d911e2bf0f3a7798e0bada299745f098e5e0be66a645dd40edea
- IArcVault.sol: 43efe14a03d8b173d16c4de36d6545352423d0acac97fde8d59c6dbd64e288c8
- MockUSDC.sol (test): 3acf83730f0208f6a61606124e9be76d73cbf84cc432a7a5fb1cfc2a6dff58b8
- foundry.toml: MODIFIED (added [fuzz] runs=1000 and [invariant] runs=128 depth=32;
  compiler settings unchanged)

Result: NO source drift. All production .sol hashes match.

## 8. Manual Review Summary

All 4 production Solidity files read in full (ArcVault.sol 694 lines, IArcVault.sol 136,
ArcVaultTypes.sol 72, ArcVaultErrors.sol 46). 16 externally callable state-changing functions
reviewed for authorized caller, input validation, state read/written, external calls, token
transfers, events, reentrancy, repeated-call behavior, zero-value behavior, timestamp
behavior, pause behavior, admin-abuse potential, and effect on principal/fees.

See: evidence/phase-5/testnet-mvp-security-gate/manual-review/manual-review.md

## 9. Production Functions Reviewed

createChallenge, depositForToday, withdrawAll, setPlatformFee, pauseCreation, pauseDeposits,
unpauseCreation, unpauseDeposits, beginOwnershipTransfer, acceptOwnership,
beginTreasuryTransfer, acceptTreasury, beginGuardianTransfer, acceptGuardian,
withdrawPlatformFees, recoverUnsupportedToken, recoverSurplusUSDC, recoverForcedNative.
Plus: constructor, receive, fallback.

## 10. Accounting Model

Separate counters for principal (totalUserPrincipal) and fees (accruedFees). Both are ledger
values maintained by the contract, not derived from balanceOf. Balance-delta checks in
_pullExact and _pushExact enforce exact token movements. Solvency invariant
(balance >= principal + fees) holds after every operation.

See: evidence/phase-5/testnet-mvp-security-gate/accounting/accounting-model.md

## 11. Principal-Safety Result

PASS. A user can withdraw exactly their entitled principal, no more. Withdrawal amount is not
caller-controlled. Double-withdrawal reverts (ChallengeClosed). Cross-user withdrawal reverts
(NotChallengeOwner). Verified by 1,000-run fuzz (testFuzz_WithdrawReturnsExactDepositedPrincipal)
and invariant (invariant_BalanceCoversAllPrincipal).

## 12. Fee-Isolation Result

PASS. Fees and principal use separate counters. Fee withdrawal only reduces accruedFees;
never touches totalUserPrincipal. Verified by invariant_FeesIsolatedFromPrincipal (128 runs)
and testTreasuryWithdrawalCannotTouchPrincipal.

## 13. Solvency Result

PASS. Contract balance >= totalUserPrincipal + accruedFees after every operation. Verified by
invariant_ContractAlwaysSolvent (128 runs, 4096 calls) and testContractAccountingSolvency.

## 14. Withdrawal-Safety Result

PASS. Withdrawal is unconditional (no pause, no role gate, no time-lock). Recipient is fixed
to the challenge owner. CEI ordering: principal zeroed and status terminal before the push.
nonReentrant guard. No path can trap or redirect principal.

## 15. Access-Control Result

PASS. Three narrowly scoped roles (owner, guardian, treasury), all two-step. Owner: admin
(fee, pause, recovery, role transfer). Guardian: pause-only. Treasury: fee-withdrawal-only.
No role can touch user principal. Role renunciation does not brick withdrawals.
All unauthorized calls revert. Verified by ArcVaultRoleAbuse.t.sol (19 tests) + fuzz
(testFuzz_UnauthorizedFeeSetter, testFuzz_UnauthorizedFeeWithdrawer, 1000 runs each).

## 16. Pause Result

PASS. Pause blocks only creation and deposits. Withdrawal has NO pause check (core product
promise). Pause cannot create duplicate accounting, cannot permit unauthorized withdrawal,
cannot seize funds. Guardian can pause but not unpause. Verified by ArcVaultPause.t.sol (15
tests) + testWithdrawalDuringFullEmergency.

## 17. Reentrancy Result

PASS. Every value-moving function is nonReentrant + CEI. Tested with ReentrantERC20 calling
back during transferFrom/transfer: withdrawal double-spend blocked, cross-function create
blocked, fee-steal blocked. Verified by ArcVaultReentrancy.t.sol (7 tests).

## 18. State-Machine Result

PASS. Valid transitions: Active→Completed→Closed, Active→Closed (early/expired). Invalid
transitions all revert. Terminal-state resurrection impossible (Closed is permanent).
Expiry is derived (not stored), so it cannot strand principal behind a keeper. Verified by
ArcVaultStateMachine.t.sol (18 tests) + existing TimeBoundaries suite.

## 19. Timestamp-Boundary Result

PASS. Exclusive deadline (deposit valid while ts < deadline). At-exact-deadline reverts.
One-second-before accepted. One-second-after triggers ExpiredWithdrawal. Verified by
ArcVaultTimeBoundaries.t.sol (10 tests) + testFuzz_DeadlineExclusiveBoundary (1000 runs).

## 20. Token-Behavior Result

PASS. Standard ERC-20 works correctly. Fee-on-transfer rejected at entry (_pullExact delta
check). Reverting token propagates revert with no partial state. Direct transfers create
only surplus (no false liabilities). One INFORMATIONAL finding (F-01) on push-side asymmetry
for fee-on-transfer tokens, accepted as testnet-only. Verified by ArcVaultReentrancy.t.sol +
ArcVaultAccounting.t.sol.

## 21. Event/Error Result

PASS. Critical actions emit expected events with correct values. Failed operations emit no
misleading success events. Custom errors match actual failure conditions. Verified by
ArcVaultEvents.t.sol (8 tests) + ArcVaultWithdrawal event tests.

## 22. Focused Test Results

61 new focused security tests added across 5 files. All pass. Existing 157 tests unchanged
and pass. See: evidence/phase-5/testnet-mvp-security-gate/focused-tests/focused-tests.md

## 23. Fuzz Results

11 properties, 1,000 runs each (10,001 total evaluations). Zero failures. No run count
lowered. See: evidence/phase-5/testnet-mvp-security-gate/fuzz/fuzz-results.md

## 24. Invariant Results

6 invariants, 128 runs, depth 32 (24,576 total call-sequence evaluations). Zero failures.
One initial model-tracking bug in the Handler was fixed (not a contract defect).
See: evidence/phase-5/testnet-mvp-security-gate/invariants/invariant-results.md

## 25. Attack-Matrix Results

40 scenarios executed. 35 PASS, 5 NOT APPLICABLE (with source-based justification), 0 FAIL.
See: evidence/phase-5/testnet-mvp-security-gate/attack-matrix/attack-matrix.md

## 26. Confirmed Findings

1 finding: F-01 (INFORMATIONAL) — fee-on-transfer push-side asymmetry. Not a defect under the
approved USDC-only model. Accepted as testnet-only limitation.
See: evidence/phase-5/testnet-mvp-security-gate/findings/findings.md

No Critical, High, Medium, or Low findings.

## 27. Fixes Applied

NONE. No production Solidity source was modified. No source fix was required because no
defect was found. The foundry.toml change (adding [fuzz] and [invariant] config sections)
is a test-runner config addition, not a compiler or source change.

## 28. Full Regression Result

218 tests, 0 failed, 0 skipped. 16 test suites. All pass.
See: evidence/phase-5/testnet-mvp-security-gate/regression/full-regression.txt

## 29. ABI Comparison

Current canonical ABI hash: fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50
Part 2 baseline ABI hash: fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50
Result: IDENTICAL. No ABI drift.

## 30. Storage-Layout Comparison

Semantic comparison (labels/slots/offsets/types): IDENTICAL to Part 2 baseline.
Only astId values and type-name astId suffixes differ (compiler-internal, no storage impact).
See: evidence/phase-5/testnet-mvp-security-gate/storage-layout/storage-layout.md

## 31. Bytecode and Contract-Size Comparison

Runtime bytecode: 20,079 bytes (margin 4,497 under EIP-170 24,576 limit) — UNCHANGED size.
Creation bytecode: 21,502 bytes — UNCHANGED size.
Hash differs from Part 1/2 only in the embedded IPFS metadata hash (path-dependent, not a
source change). Functional bytecode is stable.
See: evidence/phase-5/testnet-mvp-security-gate/bytecode/bytecode-hashes.md

## 32. Residual Risks

1. No independent third-party audit has been performed (testnet MVP scope).
2. Slither and Echidna were not executed (environment limitation; compensating manual review
   - Foundry security testing performed).
3. Timestamp-based day boundaries depend on validator timestamps (accepted residual risk per
   threat-model; saving-day model requires it).
4. Fee-on-transfer tokens are unsupported by design (delta-check rejection at entry);
   official USDC has no transfer fee, so this is not a risk under the approved model.

## 33. Mainnet Limitations

This gate does NOT authorize mainnet deployment. Mainnet requires: independent third-party
audit, Slither/Echidna execution, mainnet USDC contract verification, gas optimization
review, formal incident response plan, and multisig role custody. None of these are satisfied
by this testnet MVP gate.

## 34. Files Created or Modified

### Created (test + evidence):

- contracts/test/mocks/MaliciousTokens.sol (security-test token mocks)
- contracts/test/unit/ArcVaultReentrancy.t.sol (7 reentrancy/token tests)
- contracts/test/unit/ArcVaultRoleAbuse.t.sol (19 role-abuse tests)
- contracts/test/unit/ArcVaultStateMachine.t.sol (18 state-machine tests)
- contracts/test/unit/ArcVaultFuzz.t.sol (11 fuzz properties)
- contracts/test/unit/ArcVaultInvariants.t.sol (6 invariants + Handler)
- evidence/phase-5/testnet-mvp-security-gate/ (15 evidence files across 15 dirs)
- docs/security/phase-5/testnet-mvp-security-gate.md (this report)

### Modified (config only, no compiler setting change):

- contracts/foundry.toml (added [fuzz] runs=1000 and [invariant] runs=128 depth=32)

### NOT modified:

- contracts/src/ArcVault.sol (production source — UNCHANGED)
- contracts/src/interfaces/IArcVault.sol (UNCHANGED)
- contracts/src/libraries/ArcVaultTypes.sol (UNCHANGED)
- contracts/src/libraries/ArcVaultErrors.sol (UNCHANGED)
- contracts/test/mocks/MockUSDC.sol (UNCHANGED)
- All existing test files (UNCHANGED — none weakened or deleted)

## 35. Commits Created

1. `docs(security): add phase 5 testnet MVP security gate tests and evidence` — adds 6 test
   files, foundry.toml fuzz/invariant config, and all evidence.

Production Solidity changed: NO.

## 36. Final Verdict

TESTNET MVP SECURITY CONDITIONAL PASS

Conditions (all acceptable for testnet MVP):

- Slither not executed (environment limitation; compensating manual + Foundry security
  testing performed).
- Echidna not executed (environment limitation; Foundry invariants provide compensating
  coverage).
- No independent third-party audit (testnet MVP scope; not required for testnet).
- Fee-on-transfer push-side asymmetry (F-01, INFORMATIONAL; not exploitable under the
  immutable USDC-only model).

No unresolved Critical or High issue. No unresolved principal, withdrawal, accounting,
reentrancy, access-control, or state-machine risk. All mandatory focused tests pass. Fuzz
tests pass. Invariants pass. Full regression passes. ABI and storage changes are understood
(both unchanged). Evidence is reproducible. Working tree is clean.

## 37. Phase 6 Recommendation

Phase 6 (Arc Testnet deployment and frontend integration) is AUTHORIZED.

Authorization applies only to: Arc Testnet, verified test-token contracts, controlled
wallets, testnet-only deployment, contract verification, frontend integration, browser E2E
testing, and Builder demo release.

It does NOT authorize mainnet deployment.
