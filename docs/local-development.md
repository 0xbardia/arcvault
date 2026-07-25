# Local development

## Prerequisites

- Node.js 20.20.x
- pnpm 9.15.9
- Git
- Foundry for contract work

## Install and run

```bash
git clone https://github.com/0xbardia/arcvault.git
cd arcvault
pnpm install --frozen-lockfile
cp .env.example apps/web/.env.local
pnpm dev
```

The frontend runs at `http://localhost:3000`. Missing or invalid public Arc configuration fails closed and disables contract writes.

## Build and test

```bash
pnpm typecheck
pnpm lint
pnpm --filter @arcvault/web test
pnpm build
pnpm contracts:build
pnpm contracts:test
```

Forge is available as a pnpm devDependency (`@foundry-rs/forge`). Run it via `pnpm exec forge` or the workspace scripts below.

Before running contract tests or builds, install the forge-std dependency:

```bash
cd contracts && pnpm exec forge install foundry-rs/forge-std
```

This step is required because `contracts/lib/` is gitignored. Do not commit generated `out`, `cache`, `broadcast`, private keys or local environment files.
