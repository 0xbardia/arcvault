# Deployment Script Safety Review — Phase 6

## Script

contracts/script/DeployArcVault.s.sol

## Safety checklist

| Check                            | Result                                                                    |
| -------------------------------- | ------------------------------------------------------------------------- |
| Hardcoded private keys           | NONE (reads DEPLOYER_PRIVATE_KEY from env)                                |
| Hardcoded RPC URLs               | NONE (passed via --rpc-url flag)                                          |
| Hardcoded chain IDs              | Verified at runtime: block.chainid must equal 5042002                     |
| Hardcoded token addresses        | Official USDC enforced via constant (0x3600...0000); env value must match |
| Unsafe broadcast defaults        | NONE (no --broadcast in script; operator adds explicitly)                 |
| Mainnet fallback behavior        | NONE (chain-ID gate rejects any other chain)                              |
| Missing constructor validation   | NONE (zero-address, distinct-role, fee-cap checks before broadcast)       |
| Proxy deployment                 | NONE (direct deployment, matches non-upgradeable design)                  |
| CREATE2                          | NONE (standard CREATE via `new`)                                          |
| Post-deployment privileged calls | NONE (no setup/initialize/transfer after deploy)                          |
| Secrets in script                | NONE                                                                      |

## Constructor argument validation (in script)

1. block.chainid == 5042002 (refuses wrong network)
2. ARC_TESTNET_USDC_ADDRESS == 0x3600000000000000000000000000000000000000
3. owner, guardian, treasury != address(0)
4. owner != guardian != treasury (distinct roles)
5. platformFee <= 1_000_000 (MAX_FEE)

## Console logging

The script logs (no secrets): chain ID, USDC address, owner, guardian, treasury, platform
fee, deployer public address, and resulting ArcVault address. No private key is ever logged.

## Simulation result

Simulated on anvil fork of Arc Testnet. All gates passed. Constructor executed successfully.
Gas estimated at 5,919,686 (~0.246 USDC). See evidence/phase-6/simulation/simulation.md.

## Conclusion

The script is safe, versioned, reproducible, and validated. Ready for broadcast once the
deployment wallet is funded.
