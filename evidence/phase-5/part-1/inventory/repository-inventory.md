# Phase 5 Part 1 — Repository File Inventory

Captured 2026-07-21 (session-local). Read-only inventory; no files were modified.

## Production contract source (5 files)

| Path                                       | Role                                                        |
| ------------------------------------------ | ----------------------------------------------------------- |
| contracts/src/ArcVault.sol                 | Primary contract (694 lines)                                |
| contracts/src/interfaces/IArcVault.sol     | Curated reference interface + events                        |
| contracts/src/libraries/ArcVaultTypes.sol  | Challenge struct + status/reason/effective/assetclass enums |
| contracts/src/libraries/ArcVaultErrors.sol | All custom errors                                           |
| contracts/test/mocks/MockUSDC.sol          | Test-only 6-decimal ERC20 (NOT production)                  |

Note: contracts/src/ToolchainCheck.sol is a non-production Phase 2 compile check,
preserved but irrelevant to ArcVault security.

## Test infrastructure (13 files)

- contracts/test/ArcVaultTestBase.sol — shared fixtures/helpers
- contracts/test/mocks/MockUSDC.sol — test token
- contracts/test/ToolchainCheck.t.sol — Phase 2 bootstrap (1 test)
- contracts/test/unit/ArcVaultCreation.t.sol
- contracts/test/unit/ArcVaultDeposit.t.sol
- contracts/test/unit/ArcVaultWithdrawal.t.sol
- contracts/test/unit/ArcVaultFees.t.sol
- contracts/test/unit/ArcVaultPause.t.sol
- contracts/test/unit/ArcVaultAccessControl.t.sol
- contracts/test/unit/ArcVaultViews.t.sol
- contracts/test/unit/ArcVaultEvents.t.sol
- contracts/test/unit/ArcVaultTimeBoundaries.t.sol
- contracts/test/unit/ArcVaultAccounting.t.sol

No fuzz-only or invariant-handler test files exist yet (deferred to Phase 5 Parts 7-8).
No malicious-token mock exists yet (deferred to Phase 5 attack simulation).

## Configuration (6 files)

- contracts/foundry.toml — solc 0.8.28, cancun, optimizer=false, via_ir=true
- contracts/package.json — @openzeppelin/contracts 5.6.1
- package.json — root scripts, pnpm 9.15.9, @foundry-rs 1.7.1, prettier 3.9.5
- pnpm-workspace.yaml — workspace definition
- pnpm-lock.yaml — frozen lockfile (dependency provenance)
- apps/web/tsconfig.json, apps/web/eslint.config.mjs, apps/web/next.config.ts, apps/web/postcss.config.mjs

## Dependencies (vendored / declared)

- contracts/lib/forge-std/ — vendored clone, v1.9.2 (NOT a git submodule; no .gitmodules)
- @openzeppelin/contracts 5.6.1 (via contracts/package.json, resolved through node_modules)
- @foundry-rs/forge 1.7.1, @foundry-rs/anvil 1.7.1 (local pnpm binaries)

## ABI artifacts (1 file)

- packages/contracts/src/abi/ArcVault.json — generated ABI (97 items; 26424 bytes)
- packages/contracts/src/index.ts — exports arcVaultAbi, arcVaultDeployments (empty), deploymentStatus ("Not deployed")

## Deployment / verification scripts

- scripts/generate-abi.py — deterministic ABI generator (forge build → JSON)
- No deployment script exists (no forge script/Deploy.s.sol). No verification script.
- This is consistent with the not-deployed state.

## Phase documentation (existing reports)

- docs/product-specification.md — Phase 1 approved spec (source of truth)
- docs/state-machine.md — Phase 1 normative state-transition companion
- docs/threat-model.md — Phase 1 threat model
- docs/edge-case-matrix.md — Phase 1 edge cases
- docs/mvp-scope.md — Phase 1 scope boundaries
- docs/phase-1-report.md — Phase 1 report
- docs/phase-2-report.md — Phase 2 bootstrap report
- docs/phase-3-report.md — Phase 3 design-system report
- docs/phase-4-report.md — Phase 4 contract-core report
- docs/contract-architecture.md, docs/contract-interface.md, docs/contract-accounting.md — Phase 4 contract docs

## Environment templates

- .env.example — blank documented variable names only (no real values); verified no secrets

## CI configuration

- .github/workflows/check.yml — runs `pnpm install --frozen-lockfile` then `pnpm check` on PR/push to main

## Frontend contract configuration

- apps/web/src/lib/web3/config.ts — wagmi config; returns null when env vars absent (financial actions disabled)
- Frontend does NOT import @arcvault/contracts (confirmed in Phase 4; no financial activation)

## Previous evidence (Phase 2/3)

- Historical design/browser screenshots were excluded from public evidence.
