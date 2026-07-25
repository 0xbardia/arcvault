# Phase 5 — Part 1: Mission, Scope, Constraints, and Baseline Governance

Part 1 of 8. This document establishes the Phase 5 security mission, scope, constraints,
execution rules, evidence requirements, and baseline-governance policy for the ArcVault
smart-contract security certification. It does NOT execute any security testing. It does
NOT certify the contract. It produces a readiness verdict for beginning Part 2.

**Part 1 verdict: PART 1 CONDITIONAL PASS** (see §26 for the condition and rationale).

---

## 1. Executive Summary

ArcVault is an onchain savings-habit DApp whose central promise is unconditional: a user
can withdraw 100% of their recorded USDC principal at any time, with no fee, no penalty,
no admin approval, and no pause that can block exit. Phase 5 determines whether the
existing ArcVault contract (produced in Phase 4) is secure enough to proceed toward
controlled testnet deployment.

Part 1 is strictly a read-only governance-establishing run. Its job is to (a) confirm the
repository identity and candidate baseline are identifiable, (b) inventory the security
surface, (c) define how every later Phase 5 activity must be governed, and (d) create the
evidence architecture. No production source was modified. No security tests were run. No
secrets were exposed.

Key finding: the repository has **no git commits** — all content is untracked working-tree
state. This is the project's established no-commit workflow (documented in the Phase 2/3/4
reports), so the candidate baseline is the current working-tree state, not a commit SHA.
This is workable but imposes a provenance condition: Part 2 must freeze source-file hashes
(as captured here) rather than relying on a commit SHA, because none exists. This is the
sole reason for the CONDITIONAL verdict.

---

## 2. Phase 5 Mission

1. Determine whether the existing ArcVault smart contract is secure enough to proceed
   toward controlled testnet deployment.
2. Find reproducible vulnerabilities, accounting defects, access-control defects,
   lifecycle defects, state-machine defects, integration risks, or unsafe assumptions.
3. Preserve the approved product behavior.
4. Permit only the smallest safe source change when a real defect is proven.
5. Produce evidence that another engineer can independently reproduce.
6. Never declare PASS based only on compilation or test count.
7. Never hide incomplete tooling, failed commands, uncertainty, skipped checks, or
   unsupported claims.

---

## 3. Product Principles (must remain preserved)

- Users retain ownership of 100% of their principal.
- Users must be able to withdraw their available principal.
- No withdrawal penalties.
- No lending, staking, yield, or investment behavior.
- No custody beyond explicit contract mechanics.
- No hidden financial behavior.
- Fees (per approved spec) remain explicitly separated from user principal.
- Administrative roles never gain an undocumented ability to seize user principal.
- Pausing never silently creates permanent loss of access to user principal.

---

## 4. In-Scope Components

Identified paths (full inventory in `evidence/phase-5/part-1/inventory/`):

- **Main contract**: `contracts/src/ArcVault.sol`
- **Libraries**: `contracts/src/libraries/ArcVaultTypes.sol`, `ArcVaultErrors.sol`
- **Interface**: `contracts/src/interfaces/IArcVault.sol`
- **Custom errors**: `ArcVaultErrors.sol` (25 errors, all actively used per Phase 4)
- **Events**: 16 events declared in `ArcVault.sol`
- **Access-control**: owner/guardian/treasury two-step transfers in `ArcVault.sol`
- **Pause/emergency**: `creationPaused`/`depositsPaused` scoped flags in `ArcVault.sol`
- **Token-transfer logic**: `_pullExact`/`_pushExact` (balance-delta-checked) in `ArcVault.sol`
- **Accounting logic**: `totalUserPrincipal`, `accruedFees`, `contractAccounting()`
- **Challenge lifecycle**: `createChallenge`, `depositForToday`, `withdrawAll`
- **Fee logic**: `setPlatformFee`, `withdrawPlatformFees`
- **Treasury logic**: `withdrawPlatformFees`, `beginTreasuryTransfer`/`acceptTreasury`
- **Guardian logic**: `pauseCreation`/`pauseDeposits`, `beginGuardianTransfer`/`acceptGuardian`
- **Ownership logic**: `beginOwnershipTransfer`/`acceptOwnership`
- **Foundry tests**: 11 `.t.sol` files (9 ArcVault unit suites + base + bootstrap)
- **Fuzz tests**: NONE exist yet (deferred to Phase 5 Parts 7-8)
- **Invariant handlers**: NONE exist yet (deferred to Phase 5 Part 8)
- **Mock tokens**: `contracts/test/mocks/MockUSDC.sol` (test-only)
- **Malicious token mocks**: NONE exist yet (deferred to Phase 5 attack simulation)
- **Deployment scripts**: NONE exist (not deployed)
- **Verification scripts**: NONE exist (not deployed)
- **ABI outputs**: `packages/contracts/src/abi/ArcVault.json`
- **Storage-layout outputs**: NONE in default artifact (Part 2 must emit via `--extra-output`)
- **Gas snapshots**: NONE exist (Part 2 must capture a baseline)
- **Previous reports**: `docs/phase-{1,2,3,4}-report.md` + Phase 1 specs
- **Frontend contract config**: `apps/web/src/lib/web3/config.ts` (returns null; disabled)
- **Chain configuration**: env-driven only (no hard-coded chain ID)
- **Environment templates**: `.env.example` (blank documented vars only)
- **CI configuration**: `.github/workflows/check.yml`
- **Lockfile**: `pnpm-lock.yaml`
- **Foundry config**: `contracts/foundry.toml`
- **Solidity compiler config**: `contracts/foundry.toml` (solc 0.8.28)
- **OpenZeppelin declaration**: `contracts/package.json` (5.6.1)

---

## 5. Out-of-Scope Components

Part 1 does not touch or modify any of the above. Activities prohibited in Part 1 are
listed in §6. The following are out of scope for the _entirety_ of Phase 5 unless a later
part explicitly reopens them: frontend UI/UX changes, deployment, testnet/mainnet
transactions, contract verification submission, token-address or chain-ID changes.

---

## 6. Prohibited Actions (during Part 1)

- New product features; UI/UX changes; Hallmark/Apple-Design or any UI skill usage.
- Contract/testnet/mainnet deployment; verification submission; live transactions; wallet
  funding; activating frontend financial actions.
- Changing token addresses, chain IDs, RPC endpoints, fee policy, role permissions,
  withdrawal behavior, or product economics.
- Large refactoring; dependency/compiler/OpenZeppelin upgrades; storage-layout/ABI/event/
  function-signature/visibility changes.
- Emergency hotfixes without a proven defect; deleting failing tests; weakening assertions;
  reducing fuzz runs to pass; suppressing findings without written justification; marking
  skipped checks as successful; editing generated artifacts to fake consistency.
- Committing or exposing secrets, private keys, API keys, RPC credentials.

---

## 7. Source-Change Policy

Part 1 is read-only. The only files created during Part 1 are Phase 5 governance
documentation and evidence files under `docs/security/phase-5/` and
`evidence/phase-5/part-1/`. No production Solidity source, no existing tests, no deployment
scripts, no frontend behavior, no runtime configuration, no dependencies, and no lockfiles
were modified. (Verified: production source hashes in
`evidence/phase-5/part-1/baseline-plan/source-hashes.txt` were captured from the untouched
working tree.)

### Dirty-worktree rule

The repository was already dirty (untracked) before this run due to the project's
no-commit workflow. Part 1 did NOT discard, reset, or overwrite any existing change. The
dirty state is recorded in §21. Pre-existing untracked content is distinguished from
Part 1-created files in §24.

---

## 8. Future Defect-Fix Loop

No contract defect may be fixed in Part 1. For later parts, every source change must
follow this mandatory 15-step loop:

1. Detect → 2. Reproduce → 3. Record evidence → 4. Root cause → 5. Severity/exploitability
   → 6. Smallest safe fix design → 7. Strengthen focused regression test → 8. Apply smallest
   source change → 9. Focused test → 10. Related security tests → 11. Complete regression
   suite → 12. Re-run affected static/fuzz/invariant/attack checks → 13. Compare ABI,
   bytecode, storage layout, gas, behavior → 14. Update evidence → 15. Reassess residual risk.

Forbidden fix behavior: broad cleanup during a narrow fix; cosmetic refactor mixed with a
security fix; unrelated dependency upgrades; removing security checks to satisfy tests;
silencing findings without analysis; changing expected behavior solely to pass tests;
treating mocks as integration proof; accepting unexplained failures as flaky; claiming a
fix without a regression test when one is technically possible.

---

## 9. No-Assumption Policy

The following must NOT be assumed during Phase 5 (verification deferred to the relevant
part): Arc chain ID/RPC/explorer; USDC address/decimals; Circle deployment status;
OpenZeppelin/Solidity/Foundry/Slither/Echidna versions; deployment readiness;
upgradeability/proxy/multisig usage; ownership-transfer status; treasury/guardian address
safety; accuracy of existing reports/test counts/test coverage; that compilation or unit
tests imply security; that a paused contract is safe; that a standard-looking ERC20 behaves
safely; that the configured token is genuine; that a production address in source is
official. Part 1 only identifies which assumptions require verification (see §16, §17).

---

## 10. Official-Source Policy

Later Phase 5 parts use primary/official sources wherever possible, in this hierarchy:
(1) official Arc docs, (2) official Circle docs, (3) official Solidity docs, (4) official
Foundry docs, (5) official OpenZeppelin docs, (6) official Slither repo/docs, (7) official
Echidna repo/docs, (8) repository-pinned dependency/compiler metadata, (9) reproducible
local command output. Community posts, blogs, cached snippets, AI summaries, social media,
and third-party tutorials must not override official documentation. If official sources
disagree, record the disagreement, do not guess, prefer the most recently maintained
official source, and require explicit resolution before certification. Expected references
(arc.network, developers.circle.com, docs.soliditylang.org, book.getfoundry.sh,
docs.openzeppelin.com, github.com/crytic/slither, github.com/crytic/echidna) are validated
in Part 2, not Part 1.

---

## 11. Security Priorities

Highest-priority properties (real loss/control risks over superficial metrics):

1. User principal cannot be stolen.
2. User principal cannot silently disappear.
3. User principal cannot become permanently trapped via unintended state.
4. No user can withdraw another user's principal.
5. No user can withdraw more than entitled.
6. Fees cannot consume or masquerade as principal.
7. Admin roles cannot seize principal outside approved behavior.
8. Treasury compromise cannot rewrite user accounting.
9. Guardian compromise cannot create unauthorized withdrawals.
10. Pause controls cannot create an undocumented permanent lock.
11. Contract liabilities must not exceed supported assets under approved token assumptions.
12. State transitions must not allow duplicate completion/withdrawal/replay/resurrection/
    impossible lifecycle states.
13. External token behavior must not silently corrupt accounting.
14. Direct token transfers must not create false liabilities.
15. Reentrancy and cross-function interaction must not violate accounting/lifecycle
    invariants.
16. Timestamp boundaries must not create inconsistent rights.
17. Events must accurately represent security-critical state changes.
18. ABI and storage layout must not drift without explicit approval.
19. No hidden backdoor, unsafe arbitrary-call mechanism, delegatecall path, tx.origin
    authorization, or undocumented privileged transfer path.
20. Every PASS claim must be evidence-based.

Test count, coverage, and tool count are supporting metrics only — not substitutes for
proving these properties.

---

## 12. Severity Model

- **Critical**: direct/practical theft of user principal; unauthorized withdrawal of
  multiple users' funds; permanent insolvency; irrecoverable protocol-wide lock;
  unrestricted privilege escalation to asset loss; arbitrary execution / complete
  compromise.
- **High**: theft/lock of a meaningful subset; repeatable accounting corruption; role abuse
  materially harming users; state-machine flaw enabling unauthorized value extraction;
  pause/lifecycle defect blocking legitimate withdrawals in realistic conditions;
  exploitable token integration flaw under supported-token assumptions.
- **Medium**: limited-loss scenario requiring restrictive conditions; recoverable DoS;
  incorrect events materially damaging monitoring/safety; timestamp/boundary defect with
  limited impact; configuration risk with meaningful but non-immediate exploitability.
- **Low**: defense-in-depth weakness; minor griefing; non-critical gas issue; minor spec
  mismatch with no realistic asset-loss path.
- **Informational**: readability; documentation; non-security optimization; explicitly
  accepted design characteristic.

Severity is justified using: preconditions, attack complexity, required privileges, user
interaction, financial impact, scope of affected users, recoverability, detectability,
repeatability, and supported deployment assumptions. Findings are not downgraded merely
because no exploit script was written; speculative concerns are not upgraded without a
plausible path.

---

## 13. Certification-State Definitions

Phase 5 final certification (NOT decided in Part 1) may return only:

- **PASS**: no unresolved Critical/High; no accounting/principal-withdrawal/invariant/
  access-control ambiguity; no ABI/storage drift; required regression passes; required
  evidence reproducible; required tools run or equivalent evidence produced; no material
  claim depends on guessing.
- **CONDITIONAL PASS**: no unresolved Critical/High; remaining limitations are
  environmental/tooling/clearly non-exploitable; every limitation explicitly listed with
  impact and exact remediation work; proceeding to Phase 6 explicitly allowed or blocked.
  A missing major tool does not automatically get CONDITIONAL PASS — the lost assurance
  and compensating evidence must be evaluated.
- **FAIL**: any exploitable Critical/High remains; principal safety/solvency/accounting/
  access-control cannot be demonstrated; provenance unreliable; evidence
  fabricated/missing/contradictory; test failures unresolved; security-critical behavior
  differs from spec; contract cannot be responsibly recommended for the next phase.

Part 1 itself does not certify the contract. Part 1 produces only a Part 1 readiness
verdict (§26).

---

## 14. Repository Identity

- **Repository root**: `<repository-root>`
- **Current Git branch**: `main` (symbolic ref `refs/heads/main`)
- **Current commit SHA**: **NONE** — the repository has zero commits (`git count-objects`
  = 0 objects; `git rev-parse HEAD` fails with "ambiguous argument 'HEAD'").
- **HEAD detached**: No — HEAD points at `refs/heads/main`, but that ref has no commits.
- **Remotes**: NONE configured (`git remote -v` is empty).
- **Latest commit summary**: N/A (no commits).
- **Git status**: "No commits yet"; **125 untracked entries** (filtered, excluding
  node_modules/.next/.git/cache/out); 0 staged; 0 modified-tracked.
- **Untracked files**: all project content (the entire working tree is untracked).
- **Modified files**: 0 tracked files modified (none are tracked).
- **Staged files**: 0.
- **Submodules**: NONE (no `.gitmodules`; `contracts/lib/forge-std/` is a vendored clone).

No destructive Git commands were run.

---

## 15. Repository Inventory

See `evidence/phase-5/part-1/inventory/repository-inventory.md` for the full file-level
inventory. Summary counts:

- Production Solidity files: 4 (ArcVault + 2 libraries + 1 interface) + 1 test-only mock
- Test files: 11 `.t.sol` + 1 base helper + 1 mock = 13 test-related `.sol` files
- Configuration files: foundry.toml + 3 package.json + workspace + lockfile + web configs
- ABI artifacts: 1 (`packages/contracts/src/abi/ArcVault.json`)
- Phase documentation: 6 Phase-1 specs + 4 phase reports + 3 Phase-4 contract docs
- CI: 1 workflow (`.github/workflows/check.yml`)
- Deployment scripts: 0 (none exist; not deployed)
- Fuzz/invariant/malicious-token tests: 0 (deferred to later Phase 5 parts)

---

## 16. Product-Behavior Inventory (apparent, from docs/source names)

Every item below is the _apparent_ approved behavior derived from repository documentation
and source names. **No security inference is drawn from names or comments.** Each is marked
UNVERIFIED until validated in the appropriate later part.

- One nonterminal (Active or Completed) challenge per wallet. **UNVERIFIED**
- One immutable official USDC token (6 decimals). **UNVERIFIED** (address not set; decimals assumption unchecked against Circle)
- Challenge creation + first daily deposit + platform fee collected atomically. **UNVERIFIED**
- Fixed daily amount (0.01–10,000 USDC), required days (2–365), window (requiredDays–730). **UNVERIFIED**
- One check-in per confirmed UTC day; no catch-up; gaps allowed. **UNVERIFIED**
- Saving day = `floor(block.timestamp / 86400)`; exclusive deadline. **UNVERIFIED**
- Streak: consecutive-day increment; any gap resets to 1; best streak historical. **UNVERIFIED**
- Completion automatic when `completedDays == requiredDays`; no finalize tx. **UNVERIFIED**
- Expiry derived (not stored) when `block.timestamp >= deadline`. **UNVERIFIED**
- Single `withdrawAll`: 100% principal to owner; no fee/penalty; unpausable. **UNVERIFIED**
- Creation fee 0–1 USDC, separated from principal, slippage-guarded by `expectedFee`. **UNVERIFIED**
- Treasury withdraws only accrued fees; owner/guardian/treasury cannot touch principal. **UNVERIFIED**
- Two-step role transfers (owner/guardian/treasury); distinct roles at construction. **UNVERIFIED**
- Scoped pauses (`creationPaused`, `depositsPaused`); withdrawal never gated. **UNVERIFIED**
- Balance-delta-checked token movements; fee-on-transfer/rebasing rejected. **UNVERIFIED**
- Native sends revert; forced native recoverable to treasury. **UNVERIFIED**
- Surplus USDC recovery bounded by `balance - totalUserPrincipal - accruedFees`. **UNVERIFIED**
- Solvency invariant: `usdcBalance >= totalUserPrincipal + accruedFees`. **UNVERIFIED**

---

## 17. Security-Surface Inventory (apparent external surface)

This is an inventory, not a final audit. Validation belongs to later parts.

### Public/external functions (user-facing)

- `createChallenge(dailyAmount, requiredDays, windowDays, expectedFee)` — pulls tokens
- `depositForToday(challengeId)` — pulls tokens
- `withdrawAll(challengeId)` — pushes tokens to fixed recipient
- `receive()` / `fallback()` — revert native

### Privileged functions

- Owner: `setPlatformFee`, `pauseCreation`/`pauseDeposits`, `unpauseCreation`/`unpauseDeposits`,
  `beginOwnershipTransfer`, `beginTreasuryTransfer`, `beginGuardianTransfer`,
  `recoverUnsupportedToken`, `recoverSurplusUSDC`, `recoverForcedNative`
- Guardian: `pauseCreation`, `pauseDeposits`
- Treasury: `withdrawPlatformFees`
- Pending roles: `acceptOwnership`, `acceptTreasury`, `acceptGuardian`

### Roles

- `owner` (admin), `guardian` (pause only), `treasury` (fee withdrawal only) — all two-step,
  all distinct at construction. Plus per-challenge `owner` (the user).

### Token interactions

- `IERC20`/`SafeERC20` via `supportedToken` (immutable USDC). `safeTransferFrom` (pull) and
  `safeTransfer` (push), each balance-delta-checked in `_pullExact`/`_pushExact`.

### Native-token interactions

- `receive`/`fallback` revert `NativeTokenNotAccepted`. `recoverForcedNative` uses
  `treasury.call{value: amount}("")` (only owner, bounded by balance).

### External calls

- To `supportedToken` (USDC) only, plus the native `call` to treasury in forced-native
  recovery. No delegatecall, no arbitrary-call, no callbacks/hooks into user contracts.

### Time-dependent behavior

- `block.timestamp` for saving-day, deadline, expiry derivation, effective streak. (Spec
  accepts validator timestamp manipulation within protocol bounds as residual risk.)

### State transitions

- `None → Active` (create); `Active → Completed` (final deposit); `Active → Closed`
  (EarlyExit or ExpiredWithdrawal); `Completed → Closed` (CompletedWithdrawal). Expiry is
  derived, not stored.

### Fee / withdrawal / emergency / treasury / guardian / ownership paths

- Fee: creation collection + treasury withdrawal. Withdrawal: single `withdrawAll`.
  Emergency: scoped pauses only. Treasury: fee-only. Guardian: pause-only. Ownership:
  two-step. All enumerated in the function list above.

### Deployment assumptions / offchain assumptions

- Not deployed; no deployment manifest; chain ID/USDC address/role addresses/initial fee
  are deployment-time inputs (UNVERIFIED). Frontend financial actions disabled (web3Config
  returns null when env absent). **UNVERIFIED**

---

## 18. Candidate Baseline

Because the repository has no git commits, the **candidate baseline is the current
working-tree state** (not a commit SHA). This is the project's established no-commit
workflow (Phase 2/3/4 reports). The baseline is identifiable via source-file hashes
(captured in §19 and `evidence/phase-5/part-1/baseline-plan/`).

---

## 19. Baseline Artifacts Required Before Part 2

The following must be frozen (hash-recorded) before Part 2 testing begins. Part 1
captured the source/ABI/bytecode hashes; Part 2 must re-verify them and capture the rest.

- [x] Git commit SHA: **N/A — no commits exist** (working-tree baseline used instead)
- [x] Source-file hashes: captured — `evidence/phase-5/part-1/baseline-plan/source-hashes.txt`
- [x] ABI hash: captured (`fcdc2747...`)
- [x] Creation bytecode hash: captured (`f0ab7c8c...`) — from Phase 4 build, must be
      re-verified by Part 2 recompile
- [x] Runtime bytecode hash: captured (`15e96b7c...`) — from Phase 4 build, must be
      re-verified by Part 2 recompile
- [ ] Storage layout: NOT in default artifact — Part 2 must emit via
      `forge build --extra-output storage-layout` and hash it
- [x] Compiler version: solc 0.8.28 (from foundry.toml; UNVERIFIED until Part 2 recompile)
- [x] Compiler settings: optimizer=false, via_ir=true, evm=cancun (from foundry.toml)
- [x] Foundry configuration hash: captured (`809610a8...`)
- [x] Dependency versions: OpenZeppelin 5.6.1, foundry 1.7.1, forge-std v1.9.2
- [ ] Test-count baseline: claimed 157 by Phase 4 report — Part 2 must re-run and record
- [ ] Gas snapshot baseline: NONE exists — Part 2 must capture
- [x] Existing reports: phase-1 through phase-4 reports identified (historical only)
- [x] Dirty-worktree state: recorded (§21)

---

## 20. Existing Evidence Found

- Phase 1 specs (6 docs) + Phase 1-4 reports (4 docs) + Phase 4 contract docs (3 docs).
- Phase 2/3 browser screenshots under `docs/evidence/`.
- Compiled artifact `contracts/out/ArcVault.sol/ArcVault.json` (from Phase 4 build).
- Generated ABI `packages/contracts/src/abi/ArcVault.json`.
- Phase 4 report claims 157 unit tests passing (UNVERIFIED in Part 1 — re-run in Part 2).
- No fuzz/invariant/gas-snapshot/storage-layout evidence exists yet.

These are historical evidence only. Part 1 does not certify their correctness.

---

## 21. Dirty-Worktree Analysis

- **State before Part 1**: 125 untracked entries, 0 staged, 0 modified-tracked, 0 commits.
  This is pre-existing (the project's no-commit workflow), NOT caused by Part 1.
- **Pre-existing changes**: all current project files are pre-existing untracked content.
- **Part 1-created files**: listed in §24 (governance docs + evidence files only).
- **Source provenance**: established via source-file hashes (§19), not commit SHA.
  Provenance IS establishable (the working tree is coherent and matches the Phase 4
  report's described state), but it relies on file hashes rather than git history.
- **Clean-baseline claim**: NOT made. The worktree is dirty-by-workflow and that is
  explicitly documented, not hidden.

---

## 22. Evidence Directory Structure

Created during Part 1 (no existing data deleted):

```
docs/security/phase-5/
  part-1-mission-and-constraints.md   (this file)
  phase-5-status.md
  decision-log.md

evidence/phase-5/part-1/
  repository/
  inventory/
    repository-inventory.md
  commands/
    command-log.md
  baseline-plan/
    source-hashes.txt
    bytecode-hashes.txt
  logs/
```

This structure is additive and does not duplicate the existing `docs/evidence/` convention
(Phase 2/3 screenshots), which is preserved.

---

## 23. Commands Executed

See the phase-5 verification summary for the recorded command results (10 commands:
git identity, object/reflog state, full status, file inventory, config capture, env/web3
read with secret redaction, contract source read, secret scan, baseline hash capture,
test/dependency inventory). All read-only. No production source modified. No secrets exposed.

---

## 24. Files Created or Modified During Part 1

Created (governance docs + evidence only):

- `docs/security/phase-5/part-1-mission-and-constraints.md`
- `docs/security/phase-5/phase-5-status.md`
- `docs/security/phase-5/decision-log.md`
- command transcript intentionally excluded from public evidence
- `evidence/phase-5/part-1/inventory/repository-inventory.md`
- `evidence/phase-5/part-1/baseline-plan/source-hashes.txt`
- `evidence/phase-5/part-1/baseline-plan/bytecode-hashes.txt`

**Production Solidity modified: NO.** No `.sol` source, no test, no config, no dependency,
no lockfile was modified.

---

## 25. Blockers and Uncertainties

- **No-commit repository (CONDITION, not BLOCKER)**: the absence of git commits means
  baseline provenance relies on source-file hashes rather than a commit SHA. This is
  workable (hashes captured) but is the documented condition for Part 2. It does NOT hide
  an unknown source baseline — the working tree is coherent and fully hashed.
- **Storage layout not yet emitted**: Part 2 must run
  `forge build --extra-output storage-layout` before any storage-layout claim.
- **Gas snapshot baseline absent**: Part 2 must capture one before gas-regression claims.
- **No fuzz/invariant/malicious-token tests exist**: these are Phase 5 work items, not
  Part 1 blockers.
- **External facts UNVERIFIED**: Arc chain ID, USDC address, Circle decimals, tool
  versions — all deferred to Part 2 per the no-assumption policy. None block Part 1.

No stop-condition (§16 of the brief) was triggered: no merge conflicts, no missing
production contract, no secret discovered, no destructive command, no deployment.

---

## 26. Part 1 Verdict

**PART 1 CONDITIONAL PASS**

Rationale:

- Mission and scope are unambiguous. ✔
- Repository identity is known (branch `main`). ✔
- Candidate baseline is identifiable (working-tree state, fully hashed). ✔
- Evidence architecture exists. ✔
- No prohibited action occurred; no production source changed; no secret exposed. ✔
- The single condition: the repository has no git commits, so Part 2 must freeze and
  re-verify source-file hashes (not a commit SHA) as the baseline anchor. This is a
  provenance-documentation condition, not an unknown-baseline condition — the working tree
  is coherent and every production file is hashed.

The condition does not hide an unknown source baseline. Part 2 may begin once it confirms
the captured hashes match the working tree at Part 2 start.

---

## 27. Recommendation for Part 2

Part 2 is authorized to begin. Before any security testing, Part 2 must:

1. Re-hash all production source files and confirm they match
   `evidence/phase-5/part-1/baseline-plan/source-hashes.txt`.
2. Recompile from frozen source (`pnpm contracts:build`), re-hash runtime/creation
   bytecode, and confirm against `bytecode-hashes.txt` (or document and resolve any drift).
3. Emit and hash the storage layout (`forge build --extra-output storage-layout`).
4. Re-run the unit suite and record the actual test count (independent of the Phase 4
   report claim).
5. Capture a gas-snapshot baseline.
6. Validate external facts (Arc chain, USDC address/decimals, tool versions) against
   official sources per §10.

Then proceed with static analysis, compiler-warning review, and the manual security review.
