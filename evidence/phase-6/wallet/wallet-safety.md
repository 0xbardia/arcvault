# Deployment Wallet Safety — Phase 6 (resume)

## Status: PHASE 6 STILL BLOCKED — `.env` role-collision gate violation

The `.env` file was completed and the wallet is now funded. Pre-deployment validation
was re-run against the real `.env` values (secrets never printed or scanned into evidence).

## Environment hardening (verified)

- `.env` exists: YES
- `.env` gitignored: YES (`.gitignore:2:.env`)
- `.env` git-tracked: NO (untracked)
- `.env` permissions: mode 600 (-rw-------)

## Required variables (presence only, values redacted)

| Variable             | Present         |
| -------------------- | --------------- |
| DEPLOYER_PRIVATE_KEY | YES (non-empty) |
| OWNER_ADDRESS        | YES (non-empty) |
| GUARDIAN_ADDRESS     | YES (non-empty) |
| TREASURY_ADDRESS     | YES (non-empty) |
| PLATFORM_FEE_USDC    | YES (non-empty) |

NOTE: `ARC_TESTNET_USDC_ADDRESS` (read by the script via `vm.envAddress`) is NOT present
in `.env`; only `NEXT_PUBLIC_ARC_USDC_ADDRESS` is. The simulation had to export it
explicitly. This must be added to `.env` before broadcast (value is the public, non-secret
official USDC address 0x3600000000000000000000000000000000000000).

## Derived deployer address

Derived in pure Python via `eth_keys` from `DEPLOYER_PRIVATE_KEY` (key never passed to
argv, stdout, or any subprocess): `0xc365D3ECad4FC49fcD4AaaD9c559602975A7Ca15`.

## Role validation

| Role     | Address                                    | Valid EVM | Nonzero |
| -------- | ------------------------------------------ | --------- | ------- |
| Owner    | 0xc365D3ECad4FC49fcD4AaaD9c559602975A7Ca15 | YES       | YES     |
| Guardian | 0x368202b0634E901f5376aB72b05b91DF5B3DfBEa | YES       | YES     |
| Treasury | 0xc365D3ECad4FC49fcD4AaaD9c559602975A7Ca15 | YES       | YES     |

**BLOCKER — roles NOT distinct:**

- OWNER_ADDRESS == TREASURY_ADDRESS == 0xc365...Ca15
- Both also equal the deployer address.
- Guardian (0x3682...fBEa) is the only distinct role.
- The deployment script enforces distinctness and reverts
  (`Constructor roles must be distinct`, DeployArcVault.s.sol:66-68).

## Platform fee

PLATFORM_FEE_USDC = 15000 (0.015 USDC, 6-dec base units). Within cap (<= 1,000,000): YES.

## Network (Arc Testnet, live)

- RPC: https://rpc.testnet.arc.network — responds OK
- Chain ID: 5042002 (matches expected): YES
- Block at check: 52972623
- Gas price: 21.5 gwei (21500000000 wei)
- USDC at 0x3600000000000000000000000000000000000000: name=USDC, symbol=USDC, decimals=6 — matches official

## Native balances (18-dec)

| Wallet                 | Balance                |
| ---------------------- | ---------------------- |
| Deployer 0xc365...Ca15 | 2.0                    |
| Owner 0xc365...Ca15    | 2.0 (same as deployer) |
| Guardian 0x3682...fBEa | 0.0                    |
| Treasury 0xc365...Ca15 | 2.0 (same as deployer) |

Deployer funded: YES (2.0 native, far above the ~0.127 estimated deployment cost).

## Secret scan

Scanned 198 project-owned files (excluding node_modules, .next, contracts/lib,
contracts/broadcast, contracts/cache, out/, .git, lockfiles).

- Actual deployer private key found in any file: NO
- Real suspicious 64-hex strings: 0 (all 1352 raw hits were TypeScript
  `tsconfig.tsbuildinfo` incremental-build hashes, not keys)
- Secret exposure detected: NO

## Deployment simulation (re-run with real .env values, NO broadcast)

```
forge script script/DeployArcVault.s.sol:DeployArcVault --rpc-url ... --private-key $KEY --slow
...
└─ ← [Revert] Constructor roles must be distinct
Error: script failed: Constructor roles must be distinct
SIM_EXIT=1
```

The simulation reverts at the script's own role-distinctness safety gate.

## Estimated deployment cost

- Estimated gas: 5,919,686 (from prior successful anvil-fork simulation)
- Current gas price: 21.5 gwei
- Estimated cost: 0.127273249 native (~0.127 USDC-equiv at 18-dec)
- (Prior sim at 41.5 gwei estimated ~0.246; current cheaper.)

## Required action to unblock

Fix `.env` so that OWNER, GUARDIAN, and TREASURY are three mutually distinct addresses
(and ideally none equals the deployer). Then add `ARC_TESTNET_USDC_ADDRESS=0x3600...0000`.
Re-run this validation; simulation must pass before broadcast.

## VERDICT: PHASE 6 BLOCKED — ROLE COLLISION (`.env`)

All infrastructure is ready (wallet funded, network correct, no secrets leaked), but the
`.env` role configuration fails the deployment script's own distinctness gate, so neither
simulation nor broadcast can succeed until the roles are separated.
