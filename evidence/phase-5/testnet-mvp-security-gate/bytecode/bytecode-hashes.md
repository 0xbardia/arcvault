# Final Bytecode Hashes — Testnet MVP Security Gate

Source: forge inspect ArcVault deployedBytecode / bytecode
Compiler: solc 0.8.28+commit.7893614a (forge-managed), via-IR, optimizer off, Cancun

## Runtime (deployed) bytecode

- sha256: 52e215fbed8d51be5b4b8d091f339f97c41c7e959fabe0ea4ce954b9582dcaaf
- length: 20079 bytes
- EIP-170 limit: 24,576 bytes
- margin: 4497 bytes

## Creation (init) bytecode

- sha256: 54e8724ea7e57094efe2f4f2375cfc5ffe4f5a4a3b96b39b1532fafdcf9cad52
- length: 21502 bytes

## Comparison with Part 1/2 historical hashes

Part 1/2 reported:

- runtime: 15e96b7c972d3a573ad067e6f4bbe60de460f3dac011dfbb96155b47ed08710f (20079 bytes)
- creation: f0ab7c8c88aca7f21c03bb0d5889fe5bbe7f5e4732deb89b93cd2f08a47fb5a3 (21502 bytes)

Current:

- runtime: 52e215fbed8d51be5b4b8d091f339f97c41c7e959fabe0ea4ce954b9582dcaaf (20079 bytes)
- creation: 54e8724ea7e57094efe2f4f2375cfc5ffe4f5a4a3b96b39b1532fafdcf9cad52 (21502 bytes)

## Bytecode difference explanation

The bytecode LENGTH is identical (runtime 20079, creation 21502). The hash differs ONLY in
the embedded IPFS metadata hash (CBOR trailer, last 51 bytes). This is the known Solidity
metadata-hash path dependence: the metadata hash includes absolute source paths and AST node
IDs, which shift when new test files are added to the compilation unit. The functional
bytecode (everything before the CBOR trailer) is stable.

This is NOT a source change. Production source hashes all match the baseline exactly. The
bytecode difference is cosmetic and does not affect deployed behavior, ABI, or storage
layout. Documented in Part 2 §13 as an accepted property of Solidity metadata embedding.

## Contract size verification (forge build --sizes)

ArcVault: 20,079 bytes runtime (margin 4,497 under EIP-170)
ArcVaultErrors: 62 bytes (library)
ArcVaultTypes: 62 bytes (library)
MockUSDC: 3,501 bytes (test-only)

All well under the 24,576-byte Spurious Dragon limit.
