# Contributing to ArcVault

ArcVault is an open-source Arc Testnet saving-habit application. Keep changes focused and preserve the approved product and self-custody rules.

## Setup

Use Node.js 20.20.x, pnpm 9.15.9, Git and Foundry. Follow [local development](docs/local-development.md), then run `pnpm install --frozen-lockfile`.

## Expectations

- Use a focused branch and pull request.
- Run the relevant TypeScript, ESLint, frontend, browser and Foundry checks.
- Never commit `.env`, keys, wallet backups, RPC credentials or browser profiles.
- Contract changes require explicit review of storage, ABI, deployed-address and wallet/write impact.
- ABI changes must be regenerated from the compiled contract and reviewed against the canonical package.
- UI changes require screenshots at desktop/mobile widths, 100% and 125% zoom, plus keyboard and accessibility review.
- Do not add mainnet, custody, yield, lending, reward or speculative functionality without a new product/security decision.

## Pull requests

Use the pull-request template. State explicitly whether Solidity, ABI, wallet/write logic, network behavior or mainnet behavior changed. Update documentation and the changelog when appropriate.

Security issues must follow [SECURITY.md](SECURITY.md), not a public issue.
