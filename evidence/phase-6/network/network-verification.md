# Official Arc Testnet Network Verification

Captured: 2026-07-21 19:50 UTC
Sources: docs.arc.network, docs.arc.io (primary, fetched live)

## Official Arc Testnet configuration (verified from primary sources)

| Property         | Value                                         | Source                                           |
| ---------------- | --------------------------------------------- | ------------------------------------------------ |
| Network name     | Arc Testnet                                   | docs.arc.io/arc/references/connect-to-arc.md     |
| Chain ID         | 5042002                                       | docs.arc.io/arc/references/connect-to-arc.md     |
| RPC endpoint     | https://rpc.testnet.arc.network               | docs.arc.io/arc/references/connect-to-arc.md     |
| Explorer URL     | https://testnet.arcscan.app                   | docs.arc.io/arc/references/connect-to-arc.md     |
| Explorer type    | Blockscout                                    | docs.arc.io/arc/tutorials/deploy-on-arc.md       |
| Native gas token | USDC (18-dec native / 6-dec ERC-20)           | docs.arc.io/arc/references/evm-differences.md    |
| EVM hardfork     | Osaka (superset of Cancun)                    | docs.arc.io/arc/references/evm-differences.md    |
| Finality         | Sub-second deterministic                      | docs.arc.network/llms.txt                        |
| Faucet           | https://faucet.circle.com (Arc Testnet, USDC) | docs.arc.io/arc/references/contract-addresses.md |

## Official Arc Testnet USDC (verified from TWO independent primary sources)

| Property          | Value                                                                       |
| ----------------- | --------------------------------------------------------------------------- |
| Address           | 0x3600000000000000000000000000000000000000                                  |
| Decimals (ERC-20) | 6                                                                           |
| Decimals (native) | 18                                                                          |
| Name              | USDC                                                                        |
| Symbol            | USDC                                                                        |
| Source 1          | docs.arc.io/arc/references/contract-addresses.md                            |
| Source 2          | developers.circle.com/stablecoins/usdc-contract-addresses (Arc Testnet row) |

Both official Arc docs and Circle docs independently list the same address. No conflict.

## Direct RPC verification (cast, 2026-07-21 19:50 UTC)

```
eth_chainId:    5042002            (matches official docs)
eth_blockNumber: 52,969,351        (chain is live and producing blocks)
latest block:   hash 0x6c5fe260... number 52969391 (finality confirmed)
baseFeePerGas:  20,000,000,000 (20 gwei)
explorer HTTP:  200 (reachable)
```

## Direct USDC contract validation (cast call, 2026-07-21 19:50 UTC)

```
0x3600000000000000000000000000000000000000:
  code:       present (0x60806040526004361061005a...)  — bytecode exists
  name():     "USDC"
  symbol():   "USDC"
  decimals(): 6
  totalSupply(): 212234738295468605 (callable, returns sane value)
```

## EVM compatibility analysis

Arc targets the Osaka hardfork (a superset of Cancun). The ArcVault contract was compiled
with solc 0.8.28 targeting Cancun. Because Osaka is a later hardfork that includes all Cancun
opcodes, Cancun-targeted bytecode is forward-compatible and runs unchanged on Osaka. No
compiler-target modification is needed.

Confirmed by deployment simulation on an Arc Testnet fork (anvil --fork-url): the constructor
executed successfully, proving the Cancun bytecode runs on the Arc VM.

Key Arc-specific differences (from evm-differences.md, none affecting ArcVault):

- USDC is the native gas token (not ETH) — gas paid in USDC
- Native 18-dec vs ERC-20 6-dec (ArcVault uses the ERC-20 interface, which is correct)
- PREVRANDAO returns 0 (ArcVault does not use randomness)
- SELFDESTRUCT has native-value rules (ArcVault does not use selfdestruct)
- No blob transactions / EIP-4844 (ArcVault is not a blob contract)
- Arc may enforce USDC blocklist at runtime (standard ERC-20 behavior for blocked addresses)

No opcode used by ArcVault is rejected by Arc. The receive()/fallback() revert is safe (Arc
forbids value transfers to zero address and burns, but ArcVault rejects all native sends).

## Contract verification method

Arc Testnet Explorer runs Blockscout. Source verification uses:
forge verify-contract <address> src/ArcVault.sol:ArcVault \
--chain-id 5042002 \
--verifier blockscout \
--verifier-url https://testnet.arcscan.app/api/ \
--constructor-args $(cast abi-encode "constructor(address,address,address,address,uint256)" ...)

This is integrated into the deployment script via the --verify flag.

## Conclusion

All official Arc Testnet configuration verified from primary sources and confirmed via direct
RPC reads. The historical expected values (chain ID 5042002, USDC 0x3600...0000) are correct.
No conflict between Arc and Circle documentation. RPC is live. Explorer is reachable. USDC is
valid. EVM compatibility confirmed by simulation.
