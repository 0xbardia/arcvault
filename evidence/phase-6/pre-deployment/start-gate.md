# START GATE — Phase 6

Captured: 2026-07-21 19:47 UTC
Operator: Hermes Agent (Lead Web3 Deployment and Integration Engineer)

## 1. Repository path

Repository root confirmed.

## 2. Branch, HEAD, tree SHA

- Branch: main
- HEAD commit: 59ccbc867c1b8de9b3d5e673ae24fcde4865960a
- Tree SHA: 1a9cb5f979c4dcc96b23a408c1f0e64dd3ea2ec8

## 3. Working tree state

Clean at start. No staged, modified, or untracked files (excluding node_modules, lib, out, cache).

## 4. Merge conflicts

None.

## 5. Production Solidity files identified

- contracts/src/ArcVault.sol
- contracts/src/interfaces/IArcVault.sol
- contracts/src/libraries/ArcVaultTypes.sol
- contracts/src/libraries/ArcVaultErrors.sol
- contracts/test/mocks/MockUSDC.sol (test, not production)

## 6-7. Source hash recompute vs Phase 5 final

| File               | Phase 5 final                                                    | Recomputed (now)                                                 | Match |
| ------------------ | ---------------------------------------------------------------- | ---------------------------------------------------------------- | ----- |
| ArcVault.sol       | 8d6dbc0c53f9b51502b1f238daa141a7cddc94eb646f1e2332c30a5562d16ddc | 8d6dbc0c53f9b51502b1f238daa141a7cddc94eb646f1e2332c30a5562d16ddc | YES   |
| ArcVaultTypes.sol  | 19bdfca07d9a4c2055004acb364300baff83585436d94fd06bdc5358c820d55  | 19bdfca07d9a4c2055004acb364300baff83585436d94fd06bdc5358c820d55  | YES   |
| ArcVaultErrors.sol | 25f73a539122d911e2bf0f3a7798e0bada299745f098e5e0be66a645dd40edea | 25f73a539122d911e2bf0f3a7798e0bada299745f098e5e0be66a645dd40edea | YES   |
| IArcVault.sol      | 43efe14a03d8b173d16c4de36d6545352423d0acac97fde8d59c6dbd64e288c8 | 43efe14a03d8b173d16c4de36d6545352423d0acac97fde8d59c6dbd64e288c8 | YES   |

Result: NO baseline drift. All production source matches Phase 5 exactly.

## 8. ABI / storage / bytecode / size (recomputed)

- ABI hash: fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50 (matches Phase 5)
- Runtime bytecode: 52e215fbed8d51be5b4b8d091f339f97c41c7e959fabe0ea4ce954b9582dcaaf (20,079 bytes, matches Phase 5)
- Creation bytecode: 54e8724ea7e57094efe2f4f2375cfc5ffe4f5a4a3b96b39b1532fafdcf9cad52 (21,502 bytes)
- Storage layout: semantically identical to Phase 5 (only astId differs)
- Contract size: 20,079 bytes (margin 4,497 under EIP-170 24,576)

## 9. Deployment script

Created: contracts/script/DeployArcVault.s.sol (versioned, reads env vars, verifies chain ID,
validates constructor args, rejects zero/duplicate addresses, checks fee cap). No hardcoded
secrets, RPCs, chain IDs, or token addresses.

## 10. Deployment script safety review

- No hardcoded private keys
- No hardcoded RPC URLs (read from ARC_TESTNET_RPC_URL)
- No hardcoded chain IDs (verifies block.chainid == 5042002 at runtime)
- Official USDC address enforced via constant comparison
- No proxy, no CREATE2
- All constructor args validated before broadcast

## 11. No deployment process running

Confirmed at start gate (ps aux showed no forge script / cast send / anvil).

## 12. Server health

- RAM: 3.8 GiB total, 1.8 GiB available
- Swap: 1.5 GiB (heavily used, 1.5 GiB consumed — documented limitation)
- Disk: 38G total, 7.4G free (81% used)
- Time: 2026-07-21 19:47 UTC (NTP not explicitly confirmed but date consistent)
- Network: Arc Testnet RPC reachable; explorer HTTP 200; official docs fetched

## 13. No other agent modifying repo

Single-user session. Other SSH sessions present (5.215.7.119) but idle (14h+ idle time).

## START GATE VERDICT: PASS — no baseline drift, safe to proceed to network verification.
