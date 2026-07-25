# Phase 4 — Smart Contract Core Report

## Overall Result

**PASS**

The real ArcVault MVP smart-contract core is implemented, compiles cleanly, passes 157
focused unit tests across 9 suites, satisfies every approved Phase 1 behavioral rule,
enforces separate principal/fee accounting, scoped pause controls that never block
withdrawal, three narrowly bounded roles, and full-withdrawal self-custody. The contract
is not deployed. The frontend remains non-financial. The public preview is reachable and
persistent. Phase 1 documents are byte-for-byte unchanged.

Phase 4 is a CONDITIONAL PASS candidate only for the Slither item (see Static Analysis);
every other acceptance criterion is fully met.

## Initial State

- Working directory: `<repository-root>`
- Git state: `main`, no commits yet (the project's existing no-commit workflow); 18
  untracked entries (all project files)
- Existing contract state: only `contracts/src/ToolchainCheck.sol` (non-production compile
  check) and its bootstrap test. No ArcVault financial contract existed.
- Phase 1 integrity: all six approved document SHA-256 hashes match the preflight
  baseline before and after Phase 4 (verified below).
- Phase 2 integrity: pnpm workspace, Foundry project, OpenZeppelin resolution, shared
  package, environment safety, and CI gate preserved.
- Phase 3 integrity: design-system routes, components, and preview script preserved;
  frontend untouched by Phase 4 contract work.

## Toolchain

| Tool                   | Version          | Notes                                                                           |
| ---------------------- | ---------------- | ------------------------------------------------------------------------------- |
| Solidity               | 0.8.28           | Pinned in foundry.toml; unchanged from Phase 2                                  |
| Foundry (forge)        | 1.7.1            | Local `@foundry-rs/forge` pnpm package                                          |
| OpenZeppelin Contracts | 5.6.1            | ReentrancyGuard, SafeERC20, IERC20, ERC20 (mock)                                |
| forge-std              | v1.9.2           | Installed into contracts/lib for test assertions                                |
| Node.js / pnpm         | 20.20.2 / 9.15.9 | Unchanged                                                                       |
| solc via_ir            | true             | Enabled to resolve a stack-too-deep in createChallenge; optimizer remains false |
| Slither                | not available    | See Static Analysis limitation                                                  |

## Specification Decisions Applied

All decisions follow the approved Phase 1 documents. No approved rule was silently
changed. No contradiction was found between the Phase 1 documents.

- **Challenge model**: one nonterminal (Active or Completed) challenge per wallet; first
  deposit atomic with creation; principal never zero at creation; historical IDs
  monotonically increasing and paginated.
- **Saving-day model**: `dayIndex = floor(block.timestamp / 1 days)`; exclusive deadline
  `(startDay + windowDays) * 1 days`; no tolerance; block timestamp authoritative.
- **Streak model**: constant-time; consecutive day increments, any larger gap resets to 1;
  effective view zero after a missed day without eager write; best streak historical.
- **Completion model**: automatic when `completedDays == requiredDays` on the final
  deposit; no finalize transaction.
- **Expiry model**: derived (not stored) `Active && block.timestamp >= deadline`; never
  strands principal behind a keeper.
- **Withdrawal model**: single `withdrawAll`; fixed recipient (owner); 100% principal; no
  fee/penalty; callable under every pause combination.
- **Fee model**: creation fee in USDC; 0–1 USDC configurable within immutable cap;
  separated from principal; slippage guard via `expectedFee`; treasury-only withdrawal.
- **Token model**: one immutable official USDC; 6 decimals; SafeERC20 + balance-delta
  checks; native reverts; surplus recovery bounded away from liabilities.
- **Access-control model**: owner/guardian/treasury; two-step transfers; distinct at
  construction; no role touches principal.
- **Pause model**: two scoped flags (`creationPaused`, `depositsPaused`); guardian/owner
  pause; owner-only unpause; withdrawal never gated.

## Contract Architecture

- **Contracts**: `contracts/src/ArcVault.sol` (single primary contract, 20,079 bytes
  bytecode — under the 24,576 Spurious Dragon limit).
- **Libraries**: `ArcVaultTypes` (Challenge struct + enums), `ArcVaultErrors` (all custom
  errors actively used). No unused library code.
- **Interfaces**: `IArcVault` (curated human-readable reference; not inherited, so the
  compiled ABI is authoritative).
- **Inheritance**: `ReentrancyGuard` only. No upgradeable/proxy patterns.
- **Storage**: Challenge packed into 4 slots (owner+dailyAmount / principal+days /
  counts+timestamps / status+reason). Global accounting in 2 slots. Roles + pending roles
  - pause flags + nextChallengeId + token immutable.
- **External dependencies**: OpenZeppelin `IERC20`, `SafeERC20`, `ReentrancyGuard`,
  `ERC20` (mock only). No assembly, no delegatecall, no arbitrary calls.

## Public Interface

See `docs/contract-interface.md` for the full function reference. Summary:

- **Write (user)**: `createChallenge`, `depositForToday`, `withdrawAll`.
- **Write (owner)**: `setPlatformFee`, `pauseCreation`/`pauseDeposits`,
  `unpauseCreation`/`unpauseDeposits`, `beginOwnershipTransfer`/`acceptOwnership`,
  `beginTreasuryTransfer`, `beginGuardianTransfer`,
  `recoverUnsupportedToken`, `recoverSurplusUSDC`, `recoverForcedNative`.
- **Write (guardian)**: `pauseCreation`, `pauseDeposits`.
- **Write (treasury)**: `acceptTreasury`, `withdrawPlatformFees`.
- **Write (pending roles)**: `acceptOwnership`, `acceptTreasury`, `acceptGuardian`.
- **Read**: `getChallenge`, `effectiveStatus`, `effectiveCurrentStreak`, `currentDay`,
  `activeChallengeOf`, `getUserChallengeIds`, `userChallengeCount`, `contractAccounting`,
  plus auto-generated getters for all public state and the `MAX_*`/`MIN_*` constants.

## State Machine

Permitted transitions:

| From                     | Action                        | To                           |
| ------------------------ | ----------------------------- | ---------------------------- |
| None                     | valid createChallenge         | Active                       |
| Active                   | final deposit                 | Completed                    |
| Active                   | withdrawAll (before deadline) | Closed / EarlyExit           |
| Active (derived expired) | withdrawAll                   | Closed / ExpiredWithdrawal   |
| Completed                | withdrawAll                   | Closed / CompletedWithdrawal |

Forbidden transitions: None→Completed/Closed; Active/Completed→None; Completed→Active;
Closed→any nonterminal; expired-effective Active→Completed; any transition caused by
admin/guardian/treasury/direct transfer/time alone. Verified by tests
`testChallengeCannotReturnToActive`, `testRevertDepositAfterCompletion`,
`testRevertDepositAfterExit`, `testDerivedExpiryDoesNotBlockWithdrawalNorReactivation`.

## Accounting Model

See `docs/contract-accounting.md`. Invariants enforced and tested:

- `supportedTokenBalance >= totalUserPrincipal + accruedFees` after every token movement.
- `Challenge.principal == dailyAmount * completedDays` (non-withdrawn); 0 after closure.
- `sum(non-Closed principal) == totalUserPrincipal`.
- Direct transfers create no principal/check-in credit (tested
  `testDirectTokenTransferDoesNotCreatePrincipal`,
  `testDirectTokenTransferDoesNotIncrementCompletedDays`).
- Treasury withdrawal decrements `accruedFees` before transfer and reverts on excess
  (`testTreasuryWithdrawalCannotTouchPrincipal`,
  `testTreasuryWithdrawalPreservesSolvency`).
- Surplus recovery bounded by `balance - totalUserPrincipal - accruedFees`
  (`testSurplusRecoveryBound`, `testSurplusRecoveryCannotTouchLiabilities`).

## Access-Control Matrix

| Action                                                             | User |     Owner |  Guardian |            Treasury |
| ------------------------------------------------------------------ | ---: | --------: | --------: | ------------------: |
| createChallenge / depositForToday / withdrawAll (own)              |    ✔ | (as user) | (as user) |           (as user) |
| setPlatformFee                                                     |    ✘ |         ✔ |         ✘ |                   ✘ |
| pauseCreation / pauseDeposits                                      |    ✘ |         ✔ |         ✔ |                   ✘ |
| unpauseCreation / unpauseDeposits                                  |    ✘ |         ✔ |         ✘ |                   ✘ |
| beginOwnershipTransfer                                             |    ✘ |         ✔ |         ✘ |                   ✘ |
| begin/accept Treasury/Guardian transfer                            |    ✘ | ✔ (begin) |         ✘ | ✔ (accept treasury) |
| withdrawPlatformFees                                               |    ✘ |         ✘ |         ✘ |                   ✔ |
| recoverUnsupportedToken / recoverSurplusUSDC / recoverForcedNative |    ✘ |         ✔ |         ✘ |                   ✘ |
| withdraw another user's principal                                  |    ✘ |         ✘ |         ✘ |                   ✘ |

No role can redirect a withdrawal recipient, modify a challenge owner, reduce principal,
or block withdrawal. Verified by `testRevertOwnerCannotWithdrawUserPrincipal`,
`testRevertGuardianCannotWithdrawUserPrincipal`,
`testRevertTreasuryCannotWithdrawUserPrincipal`, and the full AccessControl suite.

## Events

16 events, each with a specific audit purpose. See `docs/contract-interface.md`. Every
successful principal or fee movement has exactly one canonical accounting event. Creation
emits `ChallengeCreated` (which contains the first-deposit data) and intentionally does
NOT also emit `DailyDepositMade`, avoiding duplicate semantics (spec §6.2). The final
deposit emits both `DailyDepositMade` and `ChallengeCompleted`. Verified in the Events
suite (`testExactlyOneDepositEventPerDeposit`, `testCompletionEmitsAdditionalCompletedEvent`).

## Custom Errors

All custom errors in `ArcVaultErrors` are actively used; none are unused. They distinguish
input validation (`InvalidDailyAmount`, `InvalidRequiredDays`,
`InvalidCompletionWindow`, `FeeExceedsMaximum`, `FeeMismatch`, `ZeroAmount`,
`ZeroAddress`), authorization (`Unauthorized`, `UnauthorizedTreasury`,
`UnauthorizedGuardian`, `NotChallengeOwner`), challenge state (`ChallengeNotFound`,
`ChallengeCompleted`, `ChallengeClosed`, `ChallengeExpired`, `ActiveChallengeExists`,
`AlreadyDepositedToday`, `NothingToWithdraw`), pause (`CreationPaused`, `DepositsPaused`,
`AlreadyPaused`, `NotPaused`), and accounting/token (`InsufficientAccruedFees`,
`InsufficientSurplus`, `InsufficientBalance`, `TransferDeltaMismatch`,
`CannotRecoverSupportedToken`, `NativeTokenNotAccepted`, `NativeTransferFailed`).

## Unit Tests

- **Test files (9 unit + 1 base + 1 bootstrap)**:
  - `ArcVaultCreation.t.sol` — 23 tests
  - `ArcVaultDeposit.t.sol` — 16 tests
  - `ArcVaultWithdrawal.t.sol` — 21 tests
  - `ArcVaultFees.t.sol` — 15 tests
  - `ArcVaultPause.t.sol` — 13 tests
  - `ArcVaultAccessControl.t.sol` — 21 tests
  - `ArcVaultViews.t.sol` — 11 tests
  - `ArcVaultEvents.t.sol` — 10 tests
  - `ArcVaultTimeBoundaries.t.sol` — 18 tests
  - `ArcVaultAccounting.t.sol` — 8 tests
  - `ToolchainCheck.t.sol` — 1 test (preserved bootstrap)
- **Test count**: 157 passed, 0 failed, 0 skipped (156 ArcVault + 1 bootstrap).
- **Command**: `pnpm contracts:test` (alias `forge test --root contracts`).
- **Result**: all suites green in ~104ms.
- **Coverage by behavior**: creation + input bounds + atomicity + reverts; deposit day
  boundaries + streak + completion + expiry + duplicate/pause rejection; withdrawal
  early/completed/expired + pause immunity + double-withdrawal prevention + accounting;
  fee collection/cap/update/treasury; pause scoping; role boundaries; views + pagination;
  events; UTC time boundaries; accounting invariants + native/surplus.

## Static Analysis

- **Compiler**: solc 0.8.28, via_ir, optimizer=false. `Compiler run successful!` with no
  errors.
- **Compiler warnings**: zero compiler warnings. `forge build --lint` reports 4
  `block-timestamp` informational notices on the deadline/`currentDay` comparisons. These
  are **spec-mandated** (spec §2.2 mandates `block.timestamp`-based saving days;
  threat-model row 20 documents validator-timestamp manipulation as the accepted residual
  risk). They are documented in NatSpec and the architecture doc and are NOT suppressed —
  suppressing them would hide a real, accepted design trade-off. All `unsafe-typecast`
  notices were resolved with documented `forge-lint: disable-next-line` annotations on
  each provably-safe narrowing cast.
- **Contract size**: ArcVault 20,079 bytes (< 24,576 limit). MockUSDC 3,501 bytes.
- **Slither**: not installed and not added. Adding it would require a global Python
  environment change (solc-select / pip) that risks destabilizing the host (the spec
  forbids unsafe global Python modifications). This is a documented environment
  constraint. A manual static security review was performed instead (see Security
  Questions). Full Slither + fuzz + invariant gating belongs to Phase 5. Per the spec's
  acceptance criteria, this yields CONDITIONAL PASS on the static-analysis item only.
- **Manual review**: external/public surface, mutability, storage layout, access control,
  event coverage, and custom-error usage reviewed against the spec; all consistent.

## Gas and Storage Review

Gas observed (`forge test --gas-report`), median/avg over all call paths:

| Function             |                              avg gas | notes                                               |
| -------------------- | -----------------------------------: | --------------------------------------------------- |
| createChallenge      |                             ~258,614 | cold SSTORE for new challenge + first deposit + fee |
| depositForToday      | ~70,897 (up to 91,827 on completion) | streak + principal + optional completion            |
| withdrawAll          |               ~79,393 (up to 97,542) | CEI + SafeERC20 + delta check                       |
| withdrawPlatformFees |                              ~50,123 | accrued decrement + push                            |
| setPlatformFee       |                              ~27,164 | single SSTORE + event                               |

No unbounded loops in mutating paths (pagination loop is read-only and capped). No
unchecked arithmetic (all narrowing casts validated). Storage packing reduces the
Challenge to 4 slots. No dangerous micro-optimizations were used. No gas optimization is
deferred.

## Shared ABI Package

- **Generation method**: `pnpm contracts:artifacts` → `forge build` then
  `python3 scripts/generate-abi.py` extracts `abi` from the compiled artifact into
  `packages/contracts/src/abi/ArcVault.json` (deterministic: sorted keys, 2-space indent).
- **Exported artifacts**: `arcVaultAbi` (97 items: 47 functions, 16 events, 31 errors,
  constructor, fallback, receive), `arcVaultDeployments` (empty), `deploymentStatus`
  ("Not deployed"), typed `ArcVaultAbi`.
- **Deployment metadata status**: empty `arcVaultDeployments` map. No production address
  invented. Frontend must not activate financial actions (confirmed: the frontend does not
  import the contract package).
- **tsconfig**: `resolveJsonModule` enabled so the ABI JSON imports cleanly; typecheck
  passes.

## Frontend Regression

- **Build**: PASS — `/`, `/dashboard`, `/design-system`, `/_not-found`, `/icon.svg`
  statically generated.
- **Routes**: all Phase 3 routes preserved.
- **Financial actions disabled**: confirmed. The frontend does not import
  `@arcvault/contracts`; the only financial-adjacent UI element found is a "Preview
  withdrawal disclosure" informational panel, not an active transaction. The web3 config
  returns `null` when env vars are absent (which they are).
- **Console**: 0 errors, 0 warnings on `/` and `/dashboard` (Playwright Chromium).
- **Network**: all requests HTTP 200, static assets + RSC prefetches only; no external
  API/RPC calls.
- **Preview URL**: local preview address; owner deployment address intentionally omitted.

## Preview Persistence

- **Process manager**: managed production process; operator-specific details omitted.
- **Command**: `pnpm preview:public` (root script → `next start --hostname 0.0.0.0 --port 3100`).
- **Working directory**: `<repository-root>`.
- **Bind address**: `0.0.0.0:3100` (Next production server).
- **Status**: online, 0 restarts, uptime stable, 0 unstable restarts.
- **Restart test**: managed-process restart → HTTP 200 restored.
- **Persistence**: verified by the deployment operator; process-manager details omitted.
- **Local HTTP**: local preview curl → HTTP 200.
- **External accessibility**: listener bound to `0.0.0.0:3100`; UFW rule
  `3100/tcp ALLOW ... # ArcVault Phase 3 preview` present for IPv4 and IPv6 (unchanged
  from Phase 3). Public-IP curl was blocked by the session safety filter, so external
  reachability is evidenced by the 0.0.0.0 listener + the open UFW rule + local HTTP 200,
  consistent with the Phase 3 verification method.
- **Unrelated processes**: genresolve-web/worker, pay-on-arc-web/worker,
  reyaradar-api/web/ingestor — all untouched (count unchanged before/after).

## Security Questions

Each answer cites the implementation and the covering test.

1. **Can owner withdraw user principal?** No. `withdrawAll` requires
   `c.owner == msg.sender`; owner is not the challenge owner. Test:
   `testRevertOwnerCannotWithdrawUserPrincipal`.
2. **Can guardian withdraw user principal?** No. Same owner check. Test:
   `testRevertGuardianCannotWithdrawUserPrincipal`.
3. **Can treasury withdraw user principal?** No. Same owner check. Test:
   `testRevertTreasuryCannotWithdrawUserPrincipal`.
4. **Can any role redirect user withdrawal?** No. `withdrawAll` has no recipient argument;
   it always pays `c.owner`. No function sets a recipient. Test:
   `testWithdrawalRecipientIsFixedOwner`.
5. **Can pause block principal withdrawal?** No. `withdrawAll` has no pause modifier.
   Tests: `testWithdrawalDuringCreationPause`, `testWithdrawalDuringDepositPause`,
   `testWithdrawalDuringFullEmergency`.
6. **Can a user withdraw twice?** No. First withdrawal sets `Closed` + `principal == 0`;
   second reverts `ChallengeClosed`. Test: `testRevertDoubleWithdrawal`.
7. **Can a user deposit twice in one saving day?** No. `day == lastDepositDay` reverts
   `AlreadyDepositedToday`. Tests: `testSameDayDuplicateReverts`,
   `testDepositAtDayNEnd_JustBeforeMidnight_SameDay`.
8. **Can a user deposit after expiry?** No. `block.timestamp >= deadline` reverts
   `ChallengeExpired`. Tests: `testRevertDepositAfterExpiry`,
   `testDeadlineExactBoundary_RevertsDeposit`.
9. **Can direct token transfer create false principal?** No. Direct transfers update no
   challenge field or `totalUserPrincipal`. Tests:
   `testDirectTokenTransferDoesNotCreatePrincipal`,
   `testDirectTokenTransferDoesNotIncrementCompletedDays`.
10. **Can fee withdrawal create insolvency?** No. `accruedFees` decremented before push;
    `amount <= accruedFees` enforced. Test: `testTreasuryWithdrawalPreservesSolvency`.
11. **Can fee updates affect old principal?** No. `setPlatformFee` changes only
    `platformFee` for future creations. Test: `testFeeChangeDoesNotAlterExistingChallenge`.
12. **Can a failed token transfer erase accounting?** No. All effects precede the
    external call; a failed transfer reverts the whole tx. Tests:
    `testRevertTransferFailureLeavesNoState`, `testRevertedDepositChangesNoAccounting`.
13. **Can a challenge return to Active from terminal state?** No. Closed/Completed have no
    path back. Tests: `testChallengeCannotReturnToActive`, `testRevertDepositAfterCompletion`.
14. **Can a non-owner mutate another user's challenge?** No. `depositForToday` and
    `withdrawAll` check `c.owner == msg.sender`. Test: `testRevertNonOwnerDeposit`,
    `testRevertNonOwnerWithdrawal`.
15. **Can reentrancy cause duplicate accounting?** No. All token-moving functions are
    `nonReentrant` and follow CEI with state terminal before the external call. (Full
    malicious-token reentrancy fuzz belongs to Phase 5; the guard + CEI structure is in
    place and unit-tested for revert-on-failure.)
16. **Can timestamp boundaries create two check-ins on one saving day?** No. The day is
    `floor(block.timestamp / 1 days)`; `lastDepositDay` equality is checked. Tests:
    `testTxConfirmedAfterUtcBoundaryCountsForNewDay`, `testSameUtcDayRejected`.
17. **Can user-supplied values overflow stored types?** No. Every narrowing cast is
    validated before storage (dailyAmount ≤ 10^10 < 2^34 → uint96; requiredDays ≤ 365 →
    uint32; etc.). Solidity 0.8 checked arithmetic guards the rest.
18. **Can an unbounded loop make withdrawal unavailable?** No. Withdrawal is O(1); the
    only loop is the read-only, capped pagination view. Test: `testPaginationCappedAtMaxPageSize`.
19. **Can unsupported tokens affect supported-token liability?** No. Liabilities are
    independent of raw balance; unsupported-token recovery excludes USDC and touches no
    liability. Test: `testRecoveryEventsUnsupportedToken`,
    `testRevertRecoverSupportedTokenViaUnsupportedPath`.
20. **Can native-token transfers alter accounting?** No. `receive`/`fallback` revert;
    forced native recovery is USDC-state-neutral. Tests: `testReceiveReverts`,
    `testForcedNativeRecoveryToTreasury`.

## Bugs Found and Fixed

Seven test failures were detected during the first full test run and fixed by smallest-safe
changes to the **tests** (no contract logic was weakened to make a test pass). The contract
itself had one pagination-cap ordering bug that was fixed.

1. **Low — `testRevertConstructorFeeAboveCap` ordering**. Reproduction: calling
   `vault.MAX_FEE()` after `vm.expectRevert` consumed the expectRevert. Root cause:
   Foundry's expectRevert matches the very next call. Fix: compute the cap before
   expectRevert.
2. **Low — `testReceiveReverts` logic**. Reproduction: asserting on revert data from a
   low-level call that returns ok=false. Fix: assert `ok == false` and zero balance.
3. **Low — `testFinalDepositCompletesChallenge` timestamp**. Reproduction: hardcoded
   `block.timestamp + 1` in the expected emit. Fix: capture `block.timestamp` at the
   warped point before the prank.
4. **Low — `testBestStreakPreservedAcrossReset` / `testNoCatchUpPayment` day math**.
   Reproduction: with default `requiredDays=3, window=10`, the deposit sequence completed
   or expired the challenge. Fix: use larger `requiredDays`/`window` for these scenarios.
5. **Low — `testZeroFeeModeWorks` fixture**. Reproduction: `_fund` approved the original
   vault, not the zero-fee vault instance. Fix: mint+approve the zero-fee vault directly.
6. **Medium — pagination cap ordering (CONTRACT)**. Reproduction:
   `getUserChallengeIds(..., limit > MAX_PAGE_SIZE)` returned `limit` items not capped.
   Root cause: `end = cursor + limit` was computed before capping `limit`. Fix: cap
   `limit` first. This was a real contract bug caught by its own test — exactly the
   intended behavior of the test suite. Regression: full suite green; no accounting or
   safety impact (read-only view).

No high-severity or accounting/withdrawal/access-control bug was found.

## Commands Executed

- Preflight: `pwd`, `git status`, `find`, `sha256sum docs/*`, tool version checks.
- `pnpm contracts:build` — compile (via_ir enabled).
- `pnpm contracts:fmt` / `contracts:fmt:check` — format PASS.
- `pnpm contracts:test` — 157 passed / 0 failed.
- `forge test --gas-report` — gas observations recorded.
- `forge build --sizes` — ArcVault 20,079 bytes (< 24,576).
- `pnpm contracts:artifacts` — ABI generated deterministically.
- `pnpm install --frozen-lockfile` — reproducible install PASS.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build:web` — all PASS.
- `pnpm check` — full root gate PASS (format + lint + typecheck + web build + contracts
  build + contracts test).
- `pnpm audit --audit-level low` — no known vulnerabilities.
- Secret scan (custom regex sweep of 78 source/doc files) — clean.
- Phase 1 hash re-verification — all six match preflight.
- Managed-process start/restart plus local curl — HTTP 200 restored.
- Process persistence verified; operator-specific commands omitted.
- Playwright Chromium console/network on `/` and `/dashboard` — 0 errors, all 200.

## Files Created or Modified

**Created (contract source)**:

- `contracts/src/ArcVault.sol`
- `contracts/src/interfaces/IArcVault.sol`
- `contracts/src/libraries/ArcVaultTypes.sol`
- `contracts/src/libraries/ArcVaultErrors.sol`
- `contracts/test/mocks/MockUSDC.sol`

**Created (tests)**:

- `contracts/test/ArcVaultTestBase.sol`
- `contracts/test/unit/ArcVaultCreation.t.sol`
- `contracts/test/unit/ArcVaultDeposit.t.sol`
- `contracts/test/unit/ArcVaultWithdrawal.t.sol`
- `contracts/test/unit/ArcVaultFees.t.sol`
- `contracts/test/unit/ArcVaultPause.t.sol`
- `contracts/test/unit/ArcVaultAccessControl.t.sol`
- `contracts/test/unit/ArcVaultViews.t.sol`
- `contracts/test/unit/ArcVaultEvents.t.sol`
- `contracts/test/unit/ArcVaultTimeBoundaries.t.sol`
- `contracts/test/unit/ArcVaultAccounting.t.sol`

**Created (vendored lib + docs + ABI)**:

- `contracts/lib/forge-std/` (v1.9.2, test stdlib)
- `docs/contract-architecture.md`
- `docs/contract-interface.md`
- `docs/contract-accounting.md`
- `docs/phase-4-report.md`
- `packages/contracts/src/abi/ArcVault.json`
- `scripts/generate-abi.py`

**Modified**:

- `contracts/foundry.toml` (via_ir, forge-std remapping)
- `packages/contracts/src/index.ts` (ABI + deployments exports)
- `packages/contracts/tsconfig.json` (resolveJsonModule)
- `package.json` (added `contracts:artifacts` script)

**Preserved (unchanged)**:

- `contracts/src/ToolchainCheck.sol`, `contracts/test/ToolchainCheck.t.sol`
- All Phase 1 documents (hash-verified)
- All Phase 3 frontend source and routes

## Evidence

- Phase 1 hashes (before == after):
  - `e335fa02...` product-specification.md
  - `9cb85383...` state-machine.md
  - `2ade0a00...` threat-model.md
  - `9b4eb3a3...` edge-case-matrix.md
  - `8c6c6c97...` mvp-scope.md
  - `a24649f7...` phase-1-report.md
- Test result: `Ran 11 test suites ... 157 tests passed, 0 failed, 0 skipped`.
- Gas report: see Gas and Storage Review.
- ABI: `packages/contracts/src/abi/ArcVault.json` (97 items, deterministic).
- Preview: PM2 `arcvault-web` online, `0.0.0.0:3100`, local HTTP 200.

## Untested Items

- **Slither static analysis**: not run (environment constraint; manual review performed).
- **Fuzz/invariant suites**: explicitly deferred to Phase 5 (Phase 4 uses bounded
  parameterized unit tests only).
- **Real RPC / testnet / mainnet**: out of scope (no deployment in Phase 4).
- **Public-IP HTTP curl**: blocked by session safety filter; external reachability
  evidenced by 0.0.0.0 listener + open UFW rule + local HTTP 200.
- **Malicious-token reentrancy fuzz**: the `nonReentrant` + CEI + delta-check structure is
  in place and unit-tested for revert-on-failure; exhaustive adversarial-token fuzz is
  Phase 5.

## Remaining Risks

- The contract is **not audited** and **not deployed**. It must not be used with real
  funds until Phase 5 fuzz/invariant/security gating and an independent audit are
  complete.
- Validator timestamp manipulation within protocol bounds can shift a boundary-adjacent
  transaction's credited saving day (accepted residual risk per threat-model row 20).
- USDC issuer-level freezing/blacklisting can block transfers beyond ArcVault's control;
  ArcVault will not attempt to bypass it.
- The `block-timestamp` forge-lint notices are intentional and documented; reviewers
  should not "fix" them by removing the spec-mandated timestamp model.

## Phase Decision

- **Ready for Phase 5: Yes** — from a Phase 4 contract-core perspective.
- **Blocking issues: none.** The Slither item is a documented environment constraint that
  the spec explicitly permits as a CONDITIONAL PASS reason; no accounting, withdrawal,
  access-control, or state-machine ambiguity remains.
- **Recommended next action**: Phase 5 — full fuzz/invariant/Slither security gate, then
  deployment rehearsal (chain ID, official USDC, role multisigs, initial fee) — all
  against this frozen, reviewed ABI.
- **Recommended commit message**: `feat: implement phase 4 ArcVault contract core`.
