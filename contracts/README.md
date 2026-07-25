# ArcVault contracts

This directory contains the ArcVault Solidity source, tests, and reviewed deployment script for the Arc Testnet MVP.

- Solidity is pinned to 0.8.28: a stable compiler compatible with OpenZeppelin Contracts 5.6 and the MVP's expected EVM feature set.
- Optimization is intentionally disabled until real contract size/gas measurements exist.
- `ArcVault.sol` is the deployed testnet contract source.
- `ToolchainCheck.sol` proves compiler, import, OpenZeppelin, and test wiring only. It holds no funds and has no privileged or financial behavior.
- Deployment credentials are never committed and deployment is not part of CI.

Commands run from the repository root:

```bash
pnpm contracts:fmt:check
pnpm contracts:build
pnpm contracts:test
```
