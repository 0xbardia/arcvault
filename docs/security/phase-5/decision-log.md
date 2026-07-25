# Phase 5 Decision Log

Every material decision made during Phase 5 is recorded here with reason, evidence,
alternatives rejected, security impact, and timestamp. Decisions are append-only.

---

## D-001 — Candidate baseline anchored on source-file hashes, not a commit SHA

- **Decision**: The Phase 5 candidate baseline is the current working-tree state, anchored
  by SHA-256 hashes of each production source file (and ABI/bytecode), not a git commit SHA.
- **Reason**: The repository has zero git commits (`git count-objects` = 0 objects;
  `git rev-parse HEAD` fails). This is the project's established no-commit workflow,
  documented in the Phase 2/3/4 reports. There is no commit to anchor on.
- **Evidence**: `git status` ("No commits yet"); `git count-objects -v` (0 objects);
  `evidence/phase-5/part-1/baseline-plan/source-hashes.txt` (5 production sources + ABI +
  foundry.toml hashed); `evidence/phase-5/part-1/baseline-plan/bytecode-hashes.txt`.
- **Alternatives rejected**:
  - Create a commit to anchor the baseline — REJECTED: Part 1 is read-only; creating a
    commit would modify git state and is outside Part 1's allowed file creation (governance
    docs + evidence only). It could also be seen as discarding or overwriting the project's
    intentional no-commit workflow.
  - Declare FAIL due to no commit — REJECTED: provenance IS establishable via file hashes;
    the working tree is coherent and matches the Phase 4 report's described state. A FAIL
    would overstate the problem.
- **Security impact**: Low. File-hash anchoring provides equivalent integrity verification
  to a commit SHA for the baseline purpose. The residual risk is that there is no git
  history to detect mid-Phase-5 tampering — mitigated by re-hashing at each part boundary.
  This is the documented CONDITION for the Part 1 verdict.
- **Date/time**: 2026-07-21 (session-local).

---

## D-002 — Part 1 verdict is CONDITIONAL PASS (not PASS, not FAIL)

- **Decision**: Part 1 returns CONDITIONAL PASS.
- **Reason**: All Part 1 PASS criteria are met (mission/scope unambiguous, identity known,
  baseline identifiable, evidence architecture exists, no prohibited action, no production
  source changed) EXCEPT that the no-commit state means Part 2 must perform a hash-
  reverification step rather than a simple `git checkout <sha>`. The condition is explicit,
  limited, documented, and does not hide an unknown source baseline.
- **Evidence**: §14, §18, §19, §21, §26 of `part-1-mission-and-constraints.md`.
- **Alternatives rejected**:
  - PASS — REJECTED: would imply a commit-anchored baseline, which does not exist.
  - FAIL — REJECTED: no stop-condition triggered; provenance is establishable.
- **Security impact**: None directly. The condition adds one verification step to Part 2.
- **Date/time**: 2026-07-21 (session-local).

---

## D-003 — forge-std treated as a vendored dependency, not a submodule

- **Decision**: `contracts/lib/forge-std/` is inventory as a vendored clone (v1.9.2), not
  a git submodule.
- **Reason**: No `.gitmodules` file exists. The directory was cloned directly (per the
  Phase 4 report). It is test infrastructure, not production source.
- **Evidence**: `cat .gitmodules` → "No such file"; `contracts/lib/forge-std/package.json`
  version 1.9.2; Phase 4 report documents the clone.
- **Alternatives rejected**: Treating it as a submodule (incorrect; no .gitmodules).
- **Security impact**: Low. forge-std is test-only (assertions, vm cheats). It is not
  imported by production source (`ArcVault.sol` imports only OpenZeppelin + local libs).
  Part 2 should still confirm no production path imports forge-std.
- **Date/time**: 2026-07-21 (session-local).

---

## D-004 — No security tests run in Part 1

- **Decision**: Part 1 ran zero security tests (no Slither, no fuzz, no invariant, no
  attack simulation, no unit-test re-run for certification).
- **Reason**: Part 1 is strictly governance-establishing and read-only per the brief.
  Existing Phase 4 test counts (157 claimed) are historical evidence only and must be
  independently re-run in Part 2/6.
- **Evidence**: command log shows only read-only commands (git, find, cat, sha256sum,
  read_file, secret scan). No `forge test`, `slither`, or `echidna` invocation.
- **Security impact**: None. This is by design; security testing belongs to Parts 2-8.
- **Date/time**: 2026-07-21 (session-local).

---

## D-005 — Secret scan performed as a stop-condition check, not a certification

- **Decision**: A regex-based secret scan of 85 source/doc files was performed during
  Part 1 and found no secret-shaped strings (excluding documented SHA256 records).
- **Reason**: The brief's stop conditions include discovering a secret in tracked/untracked
  files. The scan confirms no stop-condition trigger and that `.env.example` contains only
  blank documented variable names.
- **Evidence**: command-log Command 8; scan covered 64-hex, github/stripe/aws tokens,
  private-key blocks; 0 hits.
- **Alternatives rejected**: Skipping the scan (would leave a stop-condition unchecked).
- **Security impact**: Confirms Part 1 did not expose or depend on secrets. A deeper
  secret/credential scan may be repeated in Part 2 if deployment-adjacent files appear.
- **Date/time**: 2026-07-21 (session-local).

---

## Baseline Recovery Gate decisions

---

## D-006 — forge-std vendored dependency excluded from commit (not committed as submodule)

- **Decision**: The vendored `contracts/lib/forge-std/` clone is excluded from the baseline
  commit via `.gitignore` (`contracts/lib/`), rather than committed as a submodule or as
  regular files.
- **Reason**: `forge-std` was cloned as a plain git repository (it has its own `.git`
  directory pointing to `github.com/foundry-rs/forge-std`) and there is no `.gitmodules`.
  `git add contracts/` would embed it as a gitlink with a warning ("adding embedded git
  repository"), which breaks reproducibility — clones would not contain its contents and
  would not know how to obtain it. Committing its files directly would also include a
  nested `.git` directory.
- **Evidence**: `git add --dry-run contracts/` produced the embedded-repository warning
  before the fix; after adding `contracts/lib/` to `.gitignore`, the warning disappeared
  and `git check-ignore -v contracts/lib/forge-std/src/Test.sol` confirms the exclusion.
  forge-std version is pinned at v1.9.2 (documented in baseline-commit.md).
- **Alternatives rejected**:
  - Commit as a submodule — REJECTED: requires `.gitmodules` and changes the project's
    established structure; the project never used submodules.
  - Commit the files directly (rm the nested .git) — REJECTED: would commit ~26 third-party
    files into the ArcVault tree, inflating the baseline and mixing vendored code with
    first-party source; also non-standard for Foundry projects.
  - Commit as a gitlink (embedded repo) — REJECTED: breaks clone reproducibility.
- **Security impact**: Low. forge-std is test-only infrastructure (assertions, vm cheats);
  it is not imported by any production source file (`ArcVault.sol` imports only
  OpenZeppelin + local libs). Excluding it is standard Foundry practice. The pinned version
  (v1.9.2) is documented so setup is reproducible. Part 2/5 should still confirm no
  production path imports forge-std.
- **Date/time**: 2026-07-21 (session-local).

---

## D-007 — Baseline commit created with explicit path-group staging (no `git add .`)

- **Decision**: The baseline commit was created by staging explicit top-level path groups
  (`.editorconfig .env.example .github .gitignore .hallmark ... apps contracts docs evidence packages`)
  rather than `git add .` or `git add -A`.
- **Reason**: Deliberate staging avoids accidentally including untracked secrets, build
  output, or the embedded forge-std repo. The hardened `.gitignore` also protects, but
  explicit staging is defense-in-depth and produces a reviewable manifest.
- **Evidence**: 131 files staged; staged secret scan CLEAN; no embedded-repo warning;
  `git diff --cached --name-only | grep -E node_modules\|out\|cache` = empty.
- **Alternatives rejected**: `git add .` (blind, prohibited by the brief); `git add -A`
  (same risk); interactive `git add -p` (impractical for 131 files, no behavior change).
- **Security impact**: Positive — ensures only reviewed, classified content enters the
  baseline.
- **Date/time**: 2026-07-21 (session-local).

---

## D-008 — Phase 1 specification formatting notes left untouched

- **Decision**: The `git diff --cached --check` whitespace notes in
  `docs/product-specification.md`, `docs/edge-case-matrix.md`, and `docs/mvp-scope.md`
  (trailing whitespace, blank-line-at-EOF) were left unchanged in the baseline commit.
- **Reason**: These are the Phase 1 approved specification documents — the frozen,
  byte-for-byte-locked source of truth whose SHA-256 hashes are integrity-anchored across
  all phases. Modifying them to satisfy a whitespace linter would break the documented
  integrity chain and is explicitly prohibited (the spec is the normative source of truth).
- **Evidence**: Phase 1 document hashes match across Phase 2/3/4/5 reports; the whitespace
  is pre-existing in the approved bytes.
- **Security impact**: None. The notes are cosmetic and in documentation, not code.
- **Date/time**: 2026-07-21 (session-local).

---

## D-009 — Baseline Gate verdict: PASS; Part 1 condition resolved; Part 2 authorized

- **Decision**: The Baseline Recovery Gate returns BASELINE GATE PASS. The Part 1 condition
  (no commit SHA) is resolved by commit `9267655...`. Part 2 (Environment Validation) is
  authorized to begin.
- **Reason**: All PASS criteria are met: a real commit exists; baseline SHA recorded;
  production source hashes match Part 1 exactly; staged secret scan clean; no merge
  conflict; no unexplained drift; remaining untracked files are documented and safe (build
  output + vendored lib); no destructive action; no deployment; no production behavior
  change.
- **Evidence**: baseline-commit.md (SHA, tree, hashes); status file; this decision log.
- **Alternatives rejected**: CONDITIONAL PASS (no remaining non-security limitation); FAIL
  (no defect found).
- **Security impact**: Establishes the reproducible anchor required for trustworthy Phase 5
  security testing.
- **Date/time**: 2026-07-21 (session-local).

---

## Part 2 (Environment Validation) decisions

---

## D-010 — Build reproducibility confirmed via bytecode hash match

- **Decision**: Part 2 accepts the build as reproducible based on an exact bytecode hash
  match after a clean rebuild from the committed baseline.
- **Reason**: A clean `forge build` from commit `9267655` produced runtime sha256
  `15e96b7c...` and creation sha256 `f0ab7c8c...`, both identical to the Part 1 baseline
  hashes captured before the commit. This proves the committed source reproduces the same
  bytecode.
- **Evidence**: evidence/phase-5/part-2/commands/command-log.md (C-04, C-05); §13 of the
  Part 2 report.
- **Security impact**: Positive — security testing can proceed against a deterministic
  baseline. (Caveat noted in §13: cross-machine exact identity also depends on metadata
  source paths; single-host reproduction is exact here.)
- **Date/time**: 2026-07-21 (session-local).

---

## D-011 — Slither/Echidna absence documented as a tooling limitation, not a Part 2 blocker

- **Decision**: Slither and Echidna are recorded as not-yet-installable environment
  limitations with safe remediation plans. Part 2 returns CONDITIONAL PASS (not FAIL) on
  this basis.
- **Reason**: Slither requires an isolated Python venv, which needs `apt install
python3.12-venv` (blocked by the session safety filter) or pipx (absent); the system
  Python is PEP 668 externally-managed. Echidna requires a Haskell toolchain or an
  authorized binary download. Neither absence is a source-provenance or security-critical
  ambiguity, and neither blocks Parts 3/5/6/7. Slither's full finding set is a Part 4
  requirement (compensated by manual static review until resolved); Echidna is Part 8.
- **Evidence**: §10, §11, §25 of the Part 2 report; command-log C-08, C-09, C-10.
- **Alternatives rejected**: `pip install --break-system-packages` (explicitly warned
  against; prohibited by brief); forcing apt install despite the safety block (would
  disrespect the user's constraint); downloading an unverified Echidna binary (unsafe).
- **Security impact**: The lost assurance (automated Slither detection) is compensated by a
  thorough manual static review in Part 4. The remediation plan is reproducible and
  version-pinned, so the gap can be closed in an authorized maintenance window.
- **Date/time**: 2026-07-21 (session-local).

---

## D-012 — erc20-unchecked-transfer warnings classified as false positives (pending Part 4)

- **Decision**: The `erc20-unchecked-transfer` forge-lint warnings on ArcVault and test
  files are preliminarily classified as false positives, to be formally confirmed in Part 4.
- **Reason**: ArcVault uses `SafeERC20` (`using SafeERC20 for IERC20`) for all production
  transfers in `_pullExact`/`_pushExact`; SafeERC20 checks return values internally. The
  lint cannot follow the `using` delegation. Test-file occurrences are on direct transfers
  in test helpers (acceptable in tests).
- **Evidence**: §14 of the Part 2 report; ArcVault.sol lines 664–681 (SafeERC20 usage).
- **Security impact**: None expected; formal confirmation in Part 4 manual review.
- **Date/time**: 2026-07-21 (session-local).

---

## Testnet MVP Security Gate decisions

---

## D-013 — Bytecode hash difference investigated and classified as metadata-only

- **Decision**: The bytecode hash difference between Part 1/2 (runtime `15e96b7c...`) and the
  Testnet MVP gate run (runtime `52e215fb...`) is classified as a Solidity metadata-hash
  path-dependence artifact, NOT source drift.
- **Reason**: All 5 production source hashes match the baseline exactly. The bytecode LENGTH
  is identical (20,079 runtime, 21,502 creation). The difference is entirely in the embedded
  IPFS metadata CBOR trailer (last 51 bytes), whose content includes absolute source paths
  and AST node IDs that shift when new test files join the compilation unit. Functional
  bytecode is stable. This is the known property documented in Part 2 §13.
- **Evidence**: Source hash comparison (all match); bytecode length comparison (identical);
  CBOR trailer decode (IPFS hash differs, solc version identical). See start-gate.md §8 and
  bytecode/bytecode-hashes.md.
- **Security impact**: None. Not a BLOCKED condition. Source integrity is authoritative.
- **Date/time**: 2026-07-21 (session-local).

---

## D-014 — foundry.toml config change (fuzz/invariant sections) is additive, non-behavioral

- **Decision**: Added `[fuzz] runs = 1000` and `[invariant] runs = 128, depth = 32` sections
  to contracts/foundry.toml. This is a test-runner config addition, not a compiler setting
  change.
- **Reason**: The required fuzz and invariant testing needs explicit run counts. The
  [profile.default] compiler settings (solc 0.8.28, optimizer false, via_ir true, cancun)
  are UNCHANGED. The fuzz/invariant sections only affect how forge executes tests, not how
  it compiles production source. The foundry.toml hash changed (809610a8 → new), but this is
  documented and does not affect ABI, storage layout, or bytecode.
- **Evidence**: git diff contracts/foundry.toml shows only additive [fuzz]/[invariant]
  sections; [profile.default] and [fmt] unchanged.
- **Security impact**: None. Enables the required security testing without altering the build.
- **Date/time**: 2026-07-21 (session-local).

---

## D-015 — F-01 (fee-on-transfer push asymmetry) classified INFORMATIONAL, accepted testnet-only

- **Decision**: The fee-on-transfer push-side asymmetry discovered during focused testing is
  classified INFORMATIONAL and accepted as a testnet-only limitation. No source fix applied.
- **Reason**: _pushExact checks the contract's OWN balance fell by the expected amount. A
  fee-on-transfer token that burns from the sender (contract) passes this check while the
  recipient gets less. This is NOT exploitable under the approved model because: (1) the
  supported token is immutable official USDC (no transfer fee); (2) _pullExact blocks
  fee-on-transfer at entry, so no principal enters through a fee-charging token; (3) the
  only trigger is USDC starting to charge fees post-deployment (requires migration).
- **Evidence**: testFeeOnTransferTokenOnWithdrawAsymmetry; findings/findings.md F-01.
- **Alternatives rejected**: Adding a recipient-amount check (would break standard tokens
  that legitimately adjust gas; unnecessary for USDC-only vault; scope expansion).
- **Security impact**: None under the approved model. Documented for defense-in-depth
  awareness.
- **Date/time**: 2026-07-21 (session-local).

---

## D-016 — Final verdict: TESTNET MVP SECURITY CONDITIONAL PASS; Phase 6 authorized

- **Decision**: The Testnet MVP Security Gate returns CONDITIONAL PASS. Phase 6 (Arc Testnet
  deployment + frontend integration) is authorized.
- **Reason**: No Critical/High/Medium/Low finding. All mandatory focused tests pass (61 new +
  157 existing = 218 total). Fuzz passes (11 properties, 1000 runs each). Invariants pass
  (6 invariants, 128 runs). Attack matrix clean (35 PASS, 5 N/A, 0 FAIL). ABI unchanged.
  Storage layout semantically identical. Production source unchanged. Conditions are all
  acceptable testnet-only limitations (Slither/Echidna not executed, no third-party audit,
  F-01 accepted).
- **Evidence**: This report and all files under evidence/phase-5/testnet-mvp-security-gate/.
- **Security impact**: Positive — contract is safe for Arc Testnet deployment and Builder
  demo under the approved product model. Does NOT authorize mainnet.
- **Date/time**: 2026-07-21 (session-local).
