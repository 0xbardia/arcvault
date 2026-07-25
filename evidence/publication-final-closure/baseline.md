# ArcVault — Publication Final Closure: Baseline

## Git State

- HEAD: `32228848907ba6f3ed5ffb58e27a59e3621d81af`
- Branch: `main`
- Message: `chore: publish ArcVault testnet MVP`
- Status: clean working tree
- Remote: none

## Environment

- pnpm: 9.15.9
- Node: 20.20.2
- Linux: 6.8.0-136-generic

## Lockfile

- `pnpm-lock.yaml`: sha256 `373c2323b66a9f02ca8ec35e004f99d651d8adb008b3141602361e4e36caa7dc`

## Root package.json Overrides

- `postcss`: `8.5.12`
- `sharp`: `0.35.0`

## Dependency Advisories (pnpm audit — full)

| Severity | Package | Installed | Patched | Advisory |
|----------|---------|-----------|---------|----------|
| CRITICAL | vitest | 2.1.9 | >=3.2.6 | GHSA-5xrq-8626-4rwp (Vitest UI arbitrary file read/exec) |
| HIGH | postcss | 8.5.12 (override) | >=8.5.18 | GHSA-r28c-9q8g-f849 (Path traversal in sourcemap auto-loading) |
| HIGH | brace-expansion | 1.1.16 + 5.0.7 | >=5.0.8 | GHSA-mh99-v99m-4gvg (DoS via unbounded expansion) |
| HIGH | vite | 5.4.21 | >=6.4.3 | GHSA-fx2h-pf6j-xcff (Windows server.fs.deny bypass) |
| MODERATE | vite | 5.4.21 | >=6.4.2 | GHSA-4w7w-66w2-5vf9 (.map path traversal) |
| MODERATE | vite | 5.4.21 | >=6.4.3 | GHSA-v6wh-96g9-6wx3 (NTLMv2 via UNC path) |
| MODERATE | esbuild | 0.21.5 | >=0.25.0 | GHSA-67mh-4wv8-2f99 (Dev server CORS) |

### Production-only (pnpm audit --prod)

| Severity | Package | Installed | Patched |
|----------|---------|-----------|---------|
| HIGH | postcss | 8.5.12 | >=8.5.18 |

All other advisories are dev-only (test/build tooling).

## Playwright Test Status

- 25 passed
- 2 failed
- 1 skipped (MetaMask/environment)

### Failed Tests

**1. `dashboard-composition.spec.ts` — "landing and dashboard share product chrome"**
- Line 139: `await expect(page.locator(".testnet-banner")).toBeVisible();`
- Line 143: `await expect(page.locator(".testnet-banner")).toBeVisible();`
- Selector: CSS class `.testnet-banner`
- Root cause: TestnetBanner component only renders when `arcConfig?.isTestnet` is true. In isolated production build, the config may be null or `isTestnet` false, so the banner does not render.

**2. `premium-frontend-regression.spec.ts` — "warning banner aligns with header container"**
- Line 136-153: Query `.testnet-banner__inner` and `.app-header__inner`, check left-edge alignment
- Root cause: Same as above — TestnetBanner does not render, so `.testnet-banner__inner` is null.

### Frontend Unit Tests: 193 passed
### Foundry Tests: 218 passed
### Production Build: passed
### TypeScript + ESLint: passed

## Project Structure

- Root workspace: <public-repository-working-tree>
- Web app: apps/web (Next.js 16.2.11)
- Contracts: packages/contracts (Foundry/Solidity)
- Core deps: react 19.2.7, next 16.2.11, wagmi 3.7.3, viem 2.55.4, @tanstack/react-query 5.101.3
- Styling: tailwindcss 4.3.3, @tailwindcss/postcss 4.3.3
- Testing: vitest 2.1.9, @playwright/test 1.61.1, jsdom 25.0.1
- Linting: eslint 9.39.2, prettier 3.9.5, typescript 5.9.3

## Component State

- `TestnetBanner` (apps/web/src/components/product/testnet-banner.tsx): Renders `<aside className="testnet-banner">` with `<div className="testnet-banner__inner container-wide">` when `arcConfig?.isTestnet` is truthy.
- `arcConfig` (apps/web/src/lib/web3/config.ts): Set to `null` when config validation fails (missing env vars), or `{ ... isTestnet: true }` when valid.
- `.env.example` has all values set for Arc Testnet, but the build requires `NEXT_PUBLIC_*` env vars at build time.
