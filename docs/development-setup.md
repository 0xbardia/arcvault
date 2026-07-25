# Development setup

## Prerequisites

- Node.js 20.20.x
- pnpm 9.15.9
- Git 2.x

Foundry executables are pinned npm workspace dependencies. The contract workspace also requires its ignored Foundry libraries; provision them before running contract commands.

## Install and validate

```bash
cd <repository-root>
pnpm install --frozen-lockfile
cp .env.example apps/web/.env.local
pnpm check
```

For the first install before a lockfile exists, use `pnpm install`; all subsequent local and CI installs use `--frozen-lockfile`.

## Frontend

```bash
pnpm dev
pnpm build:web
pnpm --filter @arcvault/web start --port 3100
```

Missing or invalid Arc deployment metadata fails closed and disables contract actions. The live MVP uses the verified Arc Testnet configuration from the root environment template.

## Contracts

```bash
pnpm contracts:fmt:check
pnpm contracts:build
pnpm contracts:test
pnpm contracts:anvil
```

The Solidity source and tests are the certified testnet MVP contract surface. `ToolchainCheck.sol` remains a harmless dependency-wiring check and is not the deployed ArcVault contract.

## Quality gate

`pnpm check` runs formatting, ESLint, strict TypeScript checks, the production frontend build, Solidity compilation, and the contract test suite. Browser wallet flows require a real wallet or deterministic harness and are not a secret-bearing CI step.
