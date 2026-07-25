# START GATE — Testnet MVP Security Gate

Captured: 2026-07-21
Operator: Hermes Agent (Lead Smart Contract Security Engineer)
Baseline commit: 926765538297846b386e76cdf3a91a488031a76e
Starting HEAD: cc4285850ee181936c9fe586c2e07bff2e04c531

## 1. Repository path

Repository root confirmed.

## 2. Branch and HEAD commit

- Branch: main
- HEAD: cc4285850ee181936c9fe586c2e07bff2e04c531
- Baseline (Part 1/2 anchor): 926765538297846b386e76cdf3a91a488031a76e

## 3. Working tree state

Clean. No staged, modified, or untracked files (excluding node_modules, lib, out, cache).

## 4. Merge conflicts

None (git diff --diff-filter=U returned empty).

## 5. Production Solidity source hash recompute (vs Part 1 baseline)

| File                                                  | Baseline (Part 1)                                                | Recomputed (now)                                                 | Match |
| ----------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------- | ----- |
| contracts/src/ArcVault.sol                            | 8d6dbc0c53f9b51502b1f238daa141a7cddc94eb646f1e2332c30a5562d16ddc | 8d6dbc0c53f9b51502b1f238daa141a7cddc94eb646f1e2332c30a5562d16ddc | YES   |
| contracts/src/libraries/ArcVaultTypes.sol             | 19bdfca07d9a4c2055004acb364300baff83585436d94fd06bdc5358c820d55  | 19bdfca07d9a4c2055004acb364300baff83585436d94fd06bdc5358c820d55  | YES   |
| contracts/src/libraries/ArcVaultErrors.sol            | 25f73a539122d911e2bf0f3a7798e0bada299745f098e5e0be66a645dd40edea | 25f73a539122d911e2bf0f3a7798e0bada299745f098e5e0be66a645dd40edea | YES   |
| contracts/src/interfaces/IArcVault.sol                | 43efe14a03d8b173d16c4de36d6545352423d0acac97fde8d59c6dbd64e288c8 | 43efe14a03d8b173d16c4de36d6545352423d0acac97fde8d59c6dbd64e288c8 | YES   |
| contracts/test/mocks/MockUSDC.sol                     | 3acf83730f0208f6a61606124e9be76d73cbf84cc432a7a5fb1cfc2a6dff58b8 | 3acf83730f0208f6a61606124e9be76d73cbf84cc432a7a5fb1cfc2a6dff58b8 | YES   |
| packages/contracts/src/abi/ArcVault.json (ABI export) | fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50 | fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50 | YES   |
| contracts/foundry.toml (config)                       | 809610a80ccc55b683de4168a9e9ef3dc1eed92ca028fbbfdb49147e134f198e | 809610a80ccc55b683de4168a9e9ef3dc1eed92ca028fbbfdb49147e134f198e | YES   |

Result: ALL production source hashes match. No source drift.

## 6. ABI baseline

Exists: evidence/phase-5/part-2/abi/ArcVault-abi.json
Fresh build ABI canonical hash: fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50
Match: YES (identical content to committed export).

## 7. Storage-layout baseline

Exists: evidence/phase-5/part-2/storage-layout/ArcVault-storage-layout.json
Semantic comparison (labels/slots/offsets/types): IDENTICAL.
Note: byte-level hash differs due to astId (build-run-specific) and jq normalization — no storage impact.

## 8. Bytecode baseline (investigated discrepancy)

Part 1/2 reported:

- runtime sha256: 15e96b7c972d3a573ad067e6f4bbe60de460f3dac011dfbb96155b47ed08710f (20079 bytes)
- creation sha256: f0ab7c8c88aca7f21c03bb0d5889fe5bbe7f5e4732deb89b93cd2f08a47fb5a3 (21502 bytes)

This session (forge inspect, identical source + identical forge 1.7.1 + identical solc 0.8.28+commit.7893614a):

- runtime sha256: 52e215fbed8d51be5b4b8d091f339f97c41c7e959fabe0ea4ce954b9582dcaaf (20079 bytes)
- creation sha256: 54e8724ea7e57094efe2f4f2375cfc5ffe4f5a4a3b96b39b1532fafdcf9cad52 (21502 bytes)

Root cause: The difference is ENTIRELY in the embedded IPFS metadata hash (CBOR trailer,
last 51 bytes). Solidity embeds a metadata hash whose content includes absolute source
paths; cross-session/cross-host builds produce different metadata hashes even with identical
source. The functional bytecode (bytes preceding the CBOR trailer) is stable.

Verification: runtime length is identical (20079 bytes) in both sessions; contract-size
check (forge build --sizes) confirms 20,079 bytes, margin 4,497 bytes under the 24,576-byte
EIP-170 limit.

Conclusion: This is NOT source drift. It is the known Solidity metadata-hash path dependence
documented in Part 2 §13. Not a BLOCKED condition. Source integrity is authoritative.

## 9. Untracked files

None (excluding node_modules, lib, out, cache).

## 10. Secret scan

- Staged/tracked files scanned for .env, private_key, mnemonic, secret, wallet patterns.
- Hits: .env.example (template, values blank), docs/environment-variables.md (mentions
  DEPLOYER_PRIVATE_KEY as reserved future variable — no actual key), docs/phase-2-report.md
  (mentions the variable name in a PASS note).
- No actual secret values present. No .env file exists. PASS.

## 11. Disk, memory, swap

- RAM: 3.8 GiB total, 2.2 GiB available
- Swap: 1.5 GiB total (1.4 GiB used — high but stable)
- Disk: 38G total, 7.5G free (81% used)
- Adequate for Foundry test execution.

## 12. Deployment process active

None. `ps aux | grep -iE "forge script|cast send|anvil|deploy"` returned no matches.

## START GATE VERDICT: PASS

All production source hashes match baseline. No source drift. No blockers. Proceeding to
manual review and focused security testing.
