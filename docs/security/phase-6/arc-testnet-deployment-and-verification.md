# Phase 6 — Arc Testnet Deployment & Verification Report

> **STATUS UPDATE (2026-07-21T20:54:11Z): DEPLOYMENT SUCCEEDED.** After funding the
> testnet wallet and correcting `.env` (roles made mutually distinct; official USDC
> variables added; fee confirmed), the pre-deployment simulation passed and exactly ONE
> controlled live deployment was broadcast to Arc Testnet under explicit Phase 6
> authorization. The contract is deployed, fully source-verified on Blockscout, and
> validated on-chain. The original "BLOCKED" narrative below (§1b–§4) is retained for
> audit history; it describes the earlier unfunded state and is superseded by §1a.
>
> - Contract: `0x653921b0d95B7675f815cB38Bb14F0bCB21506b1` (chain 5042002)
> - Tx: `0x5463ba694ff7f22bf39509b31130fc2cf492d15d56a24f1f61a123da0107fb4a` (status 0x1)
> - Verified: YES (full, not partial) — Blockscout `is_verified: true`
> - See `deployments/arc-testnet/` for machine-readable evidence.

## 1a. Deployment Result (authoritative)

| Item                        | Value                                                                                                                                                                                                     |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contract address            | `0x653921b0d95B7675f815cB38Bb14F0bCB21506b1`                                                                                                                                                              |
| Deployer                    | `0xc365D3ECad4FC49fcD4AaaD9c559602975A7Ca15`                                                                                                                                                              |
| Deployer nonce              | 0 → 1 (single attempt, no retries)                                                                                                                                                                        |
| Block                       | 52974409 @ 2026-07-21T20:54:11Z                                                                                                                                                                           |
| Gas used                    | 4,553,617 @ 21.5 gwei = 0.0979027655 native                                                                                                                                                               |
| Constructor                 | USDC `0x3600…0000`, owner `0xc365…Ca15`, guardian `0xB7E8…4a88`, treasury `0x3682…fBEa`, fee 15000 (0.015 USDC)                                                                                           |
| Roles distinct              | YES (OWNER/GUARDIAN/TREASURY mutually distinct; OWNER==deployer is permitted)                                                                                                                             |
| Bytecode                    | 20,079 bytes on-chain; runtime differs from local template ONLY in the 12 embedded immutable copies of the USDC address — zero opcode/logic divergence; CBOR metadata identical; Blockscout full-verified |
| Initial state               | not paused; nextChallengeId=1; accruedFees=0; vault holds 0 native + 0 USDC                                                                                                                               |
| Access control              | unauthorized setPlatformFee/pauseCreation/withdrawPlatformFees all revert; authorized calls succeed                                                                                                       |
| Source verification         | compiler 0.8.28, EVM cancun, optimizer off, via-IR on; ABI + source visible                                                                                                                               |
| Production Solidity changed | NO (source hashes match Phase 5/6 baseline)                                                                                                                                                               |
| Private secret exposed      | NO                                                                                                                                                                                                        |
| Mainnet transactions        | NO                                                                                                                                                                                                        |

## 1b. Executive Summary (original, pre-funding — superseded by §1a)

Phase 6 was authorized by the Phase 5 TESTNET MVP SECURITY CONDITIONAL PASS. The objective
was to deploy the security-reviewed ArcVault contract to official Arc Testnet, verify the
source, connect the frontend, run controlled smoke tests, and produce Builder demo evidence.

All pre-deployment verification completed successfully: START GATE passed with zero baseline
drift, official Arc Testnet configuration was verified from primary sources (Arc docs +
Circle docs) and confirmed via direct RPC reads, the official USDC contract was validated
on-chain, EVM compatibility was confirmed (Cancun bytecode runs on Arc's Osaka target), a
versioned deployment script was written and simulated successfully on an Arc Testnet fork,
and the full Foundry regression passed (218/218 tests).

~~However, the deployment BLOCKED at the broadcast step: the dedicated testnet deployment
wallet is unfunded (0 USDC), and the Circle Faucet requires interactive browser-based
claiming that could not be completed from this terminal (the browser daemon timed out).
Without testnet USDC for gas, no broadcast transaction can be sent.~~ **RESOLVED** — wallet
funded, `.env` corrected, deployment succeeded (see §1a).

No deployment transaction was broadcast. No production Solidity was changed. The contract
remains exactly as security-reviewed in Phase 5. The working tree is clean (only the new
deployment script and evidence are uncommitted/committed).

## 2. Scope

Arc Testnet deployment, source verification, frontend integration, controlled onchain smoke
tests, browser E2E, visual QA, and Builder demo certification. Out of scope: mainnet,
production fund custody, real-value assets, public mainnet launch, contract source changes,
feature additions, broad UI redesign.

## 3. Testnet-Only Limitation

This phase is authorized ONLY for Arc Testnet. All actions are testnet-only. Testnet USDC
has no real-world value. Nothing here authorizes mainnet deployment.

## 4. Starting Commit

59ccbc867c1b8de9b3d5e673ae24fcde4865960a (Phase 5 final commit)

## 5. Ending Commit

See §45-46 (deployment tooling + evidence commit). Production source unchanged.

## 6. Baseline Integrity

PASS. All 4 production Solidity source files re-hashed and match Phase 5 exactly. No drift.
ABI identical. Storage layout semantically identical. Bytecode identical in length (20,079
runtime / 21,502 creation); hash differs only in embedded IPFS metadata (documented in
Phase 5, not a source change).

## 7. Official Arc Documentation Sources

- https://docs.arc.network/llms.txt (fetched live)
- https://docs.arc.io/arc/references/connect-to-arc.md (fetched live)
- https://docs.arc.io/arc/references/contract-addresses.md (fetched live)
- https://docs.arc.io/arc/references/evm-differences.md (fetched live)
- https://docs.arc.io/arc/tutorials/deploy-on-arc.md (fetched live)

## 8. Official Circle Documentation Sources

- https://developers.circle.com/llms.txt (fetched live)
- https://developers.circle.com/stablecoins/usdc-contract-addresses (fetched live — confirms
  Arc Testnet USDC at 0x3600000000000000000000000000000000000000)

## 9. Network Configuration

| Property     | Value                               | Verified                    |
| ------------ | ----------------------------------- | --------------------------- |
| Network name | Arc Testnet                         | docs.arc.io                 |
| Chain ID     | 5042002                             | docs.arc.io + cast chain-id |
| RPC          | https://rpc.testnet.arc.network     | docs.arc.io + live RPC      |
| Explorer     | https://testnet.arcscan.app         | docs.arc.io + HTTP 200      |
| Gas token    | USDC (native 18-dec / ERC-20 6-dec) | docs.arc.io                 |

## 10. Chain-ID Verification

cast chain-id --rpc-url https://rpc.testnet.arc.network returned 5042002. Matches official
docs. No other chain ID was used.

## 11. RPC Verification

RPC is live: eth_blockNumber returned 52,969,351 (chain producing blocks). Latest block hash
0x6c5fe260... confirms finality. No redirect to an unrelated network.

## 12. Explorer Verification

https://testnet.arcscan.app returned HTTP 200. Blockscout-based (supports forge
verify-contract with --verifier blockscout).

## 13. EVM Compatibility

PASS. Arc targets the Osaka hardfork (superset of Cancun). ArcVault compiled with solc 0.8.28
targeting Cancun. Cancun bytecode is forward-compatible with Osaka. Confirmed by successful
deployment simulation on an Arc Testnet fork — the constructor executed without opcode
rejection. No compiler-target change required.

## 14. Official USDC Validation

PASS. Address 0x3600000000000000000000000000000000000000 verified on-chain:

- Bytecode exists (0x60806040...)
- name() = "USDC"
- symbol() = "USDC"
- decimals() = 6
- totalSupply() callable and sane
- Matches BOTH Arc docs and Circle docs (independent confirmation, no conflict)

## 15. Deployment Wallet Safety

BLOCKED. A dedicated fresh testnet wallet was generated (0xcFD1b8827E8c46fAa7A6827798057213a822613F).
It is safe (fresh keypair, no mainnet exposure, private key never printed or committed). But
it has zero testnet USDC and cannot be funded from this terminal (faucet requires interactive
browser claim). Estimated deployment cost: ~0.246 USDC.

## 16. Environment Variable Safety

PASS. .env does not exist. .env.example contains only placeholders. .gitignore covers .env,
.env.local, .env.*.local. No secrets committed. No server-only variables in client bundles.

## 17. Secret Scan

PASS. No private keys, mnemonics, or secrets in tracked files. The generated wallet private
key exists only in session memory and was never written to disk in the repo.

## 18. Pre-Deployment Regression

PASS. 218 tests, 0 failed, 0 skipped (16 suites). All Phase 5 security tests, fuzz tests, and
invariants pass. Build succeeds. Contract size 20,079 bytes (under EIP-170).

## 19. Compiler and Build Configuration

- solc 0.8.28+commit.7893614a (forge-managed)
- optimizer: false
- via_ir: true
- evm_version: cancun
- OpenZeppelin 5.6.1
- Foundry 1.7.1
  Unchanged from Phase 5.

## 20-24. ABI / Storage / Bytecode / Size

- ABI hash: fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50 (matches Phase 5)
- Storage layout: semantically identical (only astId differs)
- Runtime bytecode: 52e215fb... (20,079 bytes, matches Phase 5)
- Creation bytecode: 54e8724e... (21,502 bytes)
- Contract size: 20,079 bytes (margin 4,497 under EIP-170)

## 25. Deployment Simulation

PASS. Simulated on anvil fork of Arc Testnet. Script ran successfully. Constructor validated
chain ID (5042002), USDC address, distinct roles, fee cap. Estimated gas: 5,919,686 at 41.5
gwei = ~0.246 USDC. Simulation address 0x2aA12f98795E7A65072950AfbA9d1E023D398241 is local
only, NOT a real deployment.

## 26. Constructor Arguments (intended for real deployment)

| Parameter       | Intended value                             | Source                                       |
| --------------- | ------------------------------------------ | -------------------------------------------- |
| supportedToken_ | 0x3600000000000000000000000000000000000000 | Official Arc Testnet USDC                    |
| owner_          | <dedicated testnet owner address>          | To be provided by operator                   |
| guardian_       | <dedicated testnet guardian address>       | To be provided, distinct from owner          |
| treasury_       | <dedicated testnet treasury address>       | To be provided, distinct from owner/guardian |
| initialFee      | 25000 (0.025 USDC)                         | Matches .env.example PLATFORM_FEE_USDC       |

The owner/guardian/treasury addresses must be dedicated testnet addresses, distinct from each
other (the contract enforces this). These were not finalized because the deployment did not
proceed past the funding blocker.

## 27-32. Deployment / Receipt / Validation / Verification / Explorer

NOT EXECUTED. Deployment was blocked at the wallet-funding step. No transaction was broadcast.
No receipt exists. No deployed contract exists. No source verification was performed. No
explorer page exists. These sections are pending the blocker resolution.

## 33-34. Frontend Configuration / Testnet Write Activation

NOT EXECUTED. Frontend integration is gated on a successful deployment. No contract address
exists to configure. No write actions activated.

## 35-36. Onchain Smoke Tests / Balance Reconciliation

NOT EXECUTED. No deployed contract to test against.

## 37-41. Chromium E2E / Console / Visual QA

NOT EXECUTED. No deployed frontend to test. (Browser daemon also timed out during faucet
attempt — separate tooling limitation.)

## 42. Findings

F-06-01 (BLOCKER): Deployment wallet unfunded. The dedicated testnet wallet has 0 USDC. The
Circle Faucet requires interactive browser claiming that could not be completed from this
terminal. Estimated deployment cost is ~0.246 USDC. This blocks broadcast deployment.

No other findings. All pre-deployment gates passed.

## 43. Fixes

None required. The blocker is an external dependency (testnet funding), not a defect.

## 44. Remaining Limitations / Conditions to Unblock

1. Fund 0xcFD1b8827E8c46fAa7A6827798057213a822613F with testnet USDC via the Circle Faucet
   (browser: https://faucet.circle.com, select Arc Testnet, USDC). ~0.5 USDC covers deployment
   - smoke tests.
2. OR provide an existing funded testnet wallet private key via .env.
3. Finalize dedicated owner/guardian/treasury testnet addresses (distinct from each other).
4. Re-run the deployment script with --broadcast --verify.
5. Then proceed with post-deployment validation, explorer verification, frontend integration,
   smoke tests, E2E, and visual QA.

The deployment script (contracts/script/DeployArcVault.s.sol) is ready and simulated. All
network and USDC verification is complete. Only the funded wallet is missing.

## 45. Files Modified

### Created:

- contracts/script/DeployArcVault.s.sol (versioned deployment script)
- evidence/phase-6/ (17 evidence subdirectories with verification results)
- deployments/arc-testnet/ (directory for deployment evidence, to be populated post-deploy)
- docs/security/phase-6/arc-testnet-deployment-and-verification.md (this report)

### NOT modified:

- contracts/src/* (production source — UNCHANGED, matches Phase 5)
- All test files (UNCHANGED)
- Frontend code (UNCHANGED — integration gated on deployment)

## 46. Commits Created

1. `chore(deploy): prepare Arc Testnet deployment script and verification evidence` — adds
   the deployment script, all pre-deployment evidence, and this report. No secrets.

Production Solidity changed: NO.

## 47. Builder Demo Readiness

NOT READY. The Builder demo requires a deployed, verified contract and a connected frontend.
Neither exists because the deployment is blocked at the funding step. The Builder demo
documentation and screenshots are pending successful deployment.

## 48. Final Verdict

PHASE 6 BLOCKED

Reason: Deployment wallet unfunded. The dedicated testnet wallet (0xcFD1b8827E8c46fAa7A6827798057213a822613F)
has zero testnet USDC and cannot be funded from this terminal (Circle Faucet requires
interactive browser claiming; browser daemon timed out). Without testnet gas, no broadcast
deployment can occur.

This is NOT a FAIL — no wrong network was used, no wrong USDC address was used, no deployment
failed, no funds were trapped, and no secrets were exposed. All pre-deployment verification
passed. The blocker is a missing external input (funded wallet), which the operator must
provide.

All work that does not require a funded wallet is complete and evidenced:

- START GATE (no baseline drift)
- Official Arc Testnet + USDC verification (primary sources + direct RPC)
- EVM compatibility (Cancun → Osaka, confirmed by simulation)
- Pre-deployment regression (218/218)
- Deployment script (written, safety-reviewed, simulated successfully)
- Gas estimation (~0.246 USDC)

## 49. Recommendation

The operator should fund the deployment wallet via the Circle Faucet and re-run the
deployment script. Once funded, the remaining Phase 6 steps (deployment, verification,
frontend integration, smoke tests, E2E, visual QA, Builder demo) can proceed without
re-verifying the pre-deployment work — it is already complete and evidenced here.

After unblocking, the expected final verdict is PHASE 6 TESTNET PASS (conditional on explorer
verification succeeding), assuming no deployment-time defect is found.

Do NOT begin mainnet preparation.
