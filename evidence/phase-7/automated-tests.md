# Phase 7 — automated tests

VERIFIED by real execution (`pnpm --filter @arcvault/web test`).

## Runner

- Vitest 2.1.9, jsdom environment, `@testing-library/jest-dom` matchers.
- Config: `apps/web/vitest.config.ts` (alias `@` → `src`, `@arcvault/contracts`
  → the workspace package source).

## Result

```
Test Files  4 passed (4)
     Tests  42 passed (42)
  Duration  ~15s
```

## Coverage

| File                                | Tests | What it covers                                                                                                                                                                                                                  |
| ----------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/token.test.ts`             | 15    | USDC parsing (whole, decimal, zero, max, too-many-decimals, malformed, negative, empty, exact-6-decimals); formatting (whole, fractional, zero, fixed-6); `shortenAddress`; `bigIntToPercent`                                   |
| `src/lib/config-validation.test.ts` | 8     | valid Arc Testnet config passes; missing chain id; wrong chain id; zero address; vault==USDC; localhost warning (not hard fail); bad decimals; malformed RPC URL                                                                |
| `src/lib/tx-state.test.ts`          | 10    | terminal/busy predicates for all 10 states; labels for all states; `classifyWalletError` (code 4001, name, message, fallback, null); `humanizeError` (prefix strip, shortMessage, null)                                         |
| `src/lib/contracts.test.ts`         | 9     | deployment registry has Arc Testnet entry with verified address; no mainnet entries invented; `resolveVault` fail-closed (null config, unknown chain, registry mismatch); `resolveVault` success on match; explorer URL helpers |

## Notes

- Token math uses bigint exclusively; no floating-point in any amount path.
- `resolveVault` fail-closed logic is tested via module mocks so the env-coupled
  `arcConfig` is exercised across all branches.
- Component/integration tests for the connected dashboard flows are deferred:
  they require a wagmi test setup (mock connectors + mocked public client) that
  is proportionate to Phase 9's fuller QA scope. The pure logic they depend on
  (validation, tx state, resolveVault) is fully covered.

## NOT executed in this run

- Component render tests against a mocked wagmi config (deferred — see Notes).
- End-to-end Playwright suite (no Playwright test runner is configured; the
  project uses playwright-cli for manual E2E, captured in `chromium-e2e.md`).
