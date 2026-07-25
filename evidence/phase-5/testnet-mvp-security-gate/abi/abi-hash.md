# Final ABI Hash — Testnet MVP Security Gate

Source: contracts/out/ArcVault.sol/ArcVault.json (fresh build from final source)
Method: jq -S '.abi' | sha256sum

## Canonical ABI hash

fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50

## Comparison with Part 2 baseline

Part 2 baseline hash: fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50
Current hash: fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50
Match: YES (IDENTICAL)

## Explanation

The ABI is derived from the production source, which is unchanged. The added test files
and foundry.toml fuzz/invariant config do not affect the production ABI. No ABI drift.
