# Deployment Simulation — Phase 6

## Method

Deployment simulation run on a local anvil fork of Arc Testnet:
anvil --fork-url https://rpc.testnet.arc.network --chain-id 5042002 --port 9545

The fork replicates the exact Arc Testnet VM state, so the simulation proves the constructor
executes correctly under the actual chain VM (including Osaka hardfork compatibility).

## Configuration used (simulation, all test/placeholder values)

```
ARC_TESTNET_RPC_URL      = http://127.0.0.1:9545 (anvil fork)
ARC_TESTNET_CHAIN_ID     = 5042002
ARC_TESTNET_USDC_ADDRESS = 0x3600000000000000000000000000000000000000 (official Arc USDC)
DEPLOYER_PRIVATE_KEY     = 0xac0974... (anvil default test account, NOT a real key)
OWNER_ADDRESS            = 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 (anvil test account)
GUARDIAN_ADDRESS         = 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC (anvil test account)
TREASURY_ADDRESS         = 0x90F79bf6EB2c4f870365E785982E1f101E93b906 (anvil test account)
PLATFORM_FEE_USDC        = 25000 (0.025 USDC)
```

## Result

```
Script ran successfully.

== Return ==
vault: contract ArcVault 0x2aA12f98795E7A65072950AfbA9d1E023D398241

== Logs ==
  === ArcVault Deployment Configuration ===
  USDC address:     0x3600000000000000000000000000000000000000
  Owner:            0x70997970C51812dc3A010C7d01b50e0d17dc79C8
  Guardian:         0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC
  Treasury:         0x90F79bf6EB2c4f870365E785982E1f101E93b906
  Deployer:         0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
  === Deployment Result ===
  ArcVault address: 0x2aA12f98795E7A65072950AfbA9d1E023D398241

Chain 5042002
Estimated gas price: 41.5 gwei
Estimated total gas used for script: 5,919,686
Estimated amount required: 0.245666969 USDC

SIMULATION COMPLETE.
```

## Simulation confirms

1. Script compiles and runs correctly.
2. Constructor chain-ID gate passes (5042002).
3. USDC address gate passes (0x3600...0000).
4. Role distinctness and zero-address checks pass.
5. Fee cap check passes (25,000 <= 1,000,000).
6. Constructor executes successfully on the Arc Testnet fork VM (Osaka hardfork).
7. Cancun-targeted bytecode is forward-compatible with Arc's Osaka target — no compiler
   change needed.
8. Estimated deployment cost: ~0.246 USDC (gas).

## Note

The deployed address 0x2aA12f98795E7A65072950AfbA9d1E023D398241 is from the SIMULATION ONLY
(anvil local fork, not the real Arc Testnet). It is NOT a real deployment and must not be
used. The real deployment address will differ because the broadcast transaction nonce and
deployer will differ.

Simulation artifacts (broadcast/ and cache/) are gitignored and were not committed.
