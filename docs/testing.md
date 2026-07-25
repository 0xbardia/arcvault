# Testing guide

## Automated checks

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm --filter @arcvault/web test
pnpm build
pnpm contracts:fmt:check
pnpm contracts:build
pnpm contracts:test
```

Frontend tests cover components, routes, configuration validation, BigInt normalization, wallet/network safety, transaction state and accessibility regressions. Foundry covers contract unit, fuzz, invariant, accounting, access-control, pause, reentrancy and state-machine behavior.

## Browser tests

Install Chromium for Playwright, start an isolated production server, then run:

```bash
BASE_URL=http://127.0.0.1:3105 pnpm --filter @arcvault/web exec playwright test
```

The connected-wallet case is environment-dependent and may be skipped without a real wallet harness. Tests must not use private keys or send transactions.

## Manual gates

Review landing and dashboard layouts at mobile and desktop widths, 100% and 125% zoom, keyboard navigation, focus states, wrong-network behavior, rejected signatures and transaction recovery. Real MetaMask verification on Arc Testnet is a human gate, not a substitute for automated tests.

## Baseline totals

At publication preparation: 193 frontend tests, 27 Playwright passes with 1 documented environment-dependent skip, and 218 Foundry passes.
