# Arc Testnet Deployment — ArcVault

Live deployment of **ArcVault** on Arc Testnet, executed under explicit Phase 6
authorization (one controlled deployment attempt, Arc Testnet only).

## Contract

| Field    | Value                                                                          |
| -------- | ------------------------------------------------------------------------------ |
| Name     | ArcVault                                                                       |
| Address  | `0x653921b0d95B7675f815cB38Bb14F0bCB21506b1`                                   |
| Chain    | Arc Testnet (chain ID **5042002**)                                             |
| Explorer | https://testnet.arcscan.app/address/0x653921b0d95B7675f815cB38Bb14F0bCB21506b1 |
| Verified | YES (full, not partial)                                                        |

## Deployment transaction

| Field               | Value                                                                |
| ------------------- | -------------------------------------------------------------------- |
| Tx hash             | `0x5463ba694ff7f22bf39509b31130fc2cf492d15d56a24f1f61a123da0107fb4a` |
| Deployer            | `0xc365D3ECad4FC49fcD4AaaD9c559602975A7Ca15`                         |
| Nonce               | 0 → 1 (single deployment, no retries)                                |
| Block               | 5,2974,409 (52974409)                                                |
| Timestamp           | 2026-07-21T20:54:11Z                                                 |
| Status              | 0x1 (SUCCESS)                                                        |
| Gas used            | 4,553,617                                                            |
| Effective gas price | 21.5 gwei                                                            |
| Total fee           | 0.0979027655 native (18-dec gas token)                               |
| Source commit       | 5ce49f0                                                              |

## Constructor arguments

| Arg             | Value                                                                    |
| --------------- | ------------------------------------------------------------------------ |
| usdcAddress     | `0x3600000000000000000000000000000000000000` (official Arc Testnet USDC) |
| ownerAddress    | `0xc365D3ECad4FC49fcD4AaaD9c559602975A7Ca15`                             |
| guardianAddress | `0xB7E85ddBE4C6e159AbEC46762173067d53e74a88`                             |
| treasuryAddress | `0x368202b0634E901f5376aB72b05b91DF5B3DfBEa`                             |
| platformFee     | 15000 (0.015 USDC, 6-dec base units)                                     |

Roles are mutually distinct (OWNER/GUARDIAN/TREASURY). OWNER equals the deployer
address; this is permitted — the contract's distinctness gate
(`DeployArcVault.s.sol:66-68`) requires only that the three roles differ from each
other, not that OWNER differ from the deployer.

## Verification

- Blockscout CLI submission: **Pass - Verified** (GUID `653921b0...6a5fdc73`)
- Independent API v2 check: `is_verified: true`, `is_partially_verified: false`
- Compiler `v0.8.28+commit.7893614a`, EVM `cancun`, optimizer `false`, via-IR `true`
- ABI and full source code publicly visible on the explorer
- Constructor arguments decoded and match local calldata

## Bytecode reconciliation

- On-chain runtime: 20,079 bytes (within EIP-170 limit of 24,576)
- CBOR metadata (last 52 bytes): identical to local artifact
- Full-string runtime hash differs from the local arg-free template because the
  on-chain code has the real immutable constructor values (USDC address) baked in,
  whereas the Foundry JSON artifact stores zeros as immutable placeholders. The only
  byte differences are exactly the 12 embedded copies of the USDC address leading
  byte — **zero opcode/logic divergence**. Blockscout full verification independently
  confirms the match. See `artifact-hashes.json` for the full characterization.

## Initial on-chain state (validated)

- `owner`, `guardian`, `treasury`, `supportedToken`, `platformFee` all correct
- `creationPaused = false`, `depositsPaused = false`
- `nextChallengeId = 1`, `accruedFees = 0`
- Vault native balance = 0, vault USDC balance = 0 (no unexpected funds)
- Access control enforced: unauthorized `setPlatformFee`/`pauseCreation` revert
  (`Unauthorized`); unauthorized `withdrawPlatformFees` reverts
  (`UnauthorizedTreasury`); treasury/guardian/owner calls succeed as designed

## Files

- `deployment.json` — full deployment receipt and initial state
- `constructor-arguments.json` — constructor inputs and encoded calldata
- `network.json` — Arc Testnet network parameters
- `artifact-hashes.json` — bytecode/ABI/source hashes and reconciliation
- `verification.json` — source-verification evidence

## Safety

- Production Solidity unchanged (source hashes match Phase 5/6 baseline)
- No private key printed, logged, or committed
- No mainnet transactions sent
- `.env` not committed (gitignored, mode 600)
- Broadcast artifacts (`contracts/broadcast/`, `contracts/cache/`) gitignored
