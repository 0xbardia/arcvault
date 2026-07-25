# Phase 3 — Test Matrix

| Layer               | Scope                                                    | Command        | Result | Failures   |
| ------------------- | -------------------------------------------------------- | -------------- | ------ | ---------- |
| Unit (token)        | parseUsdc, formatUsdc, shortenAddress, bigIntToPercent   | `pnpm test`    | PASS   | 0/15       |
| Unit (tx-state)     | state transitions, classifyWalletError, isReceiptTimeout | `pnpm test`    | PASS   | 0/23       |
| Unit (config)       | validateConfig, fail-closed, malformed addresses         | `pnpm test`    | PASS   | 0/9        |
| Domain (adapter)    | normalizeChallenge (object+array), goalProgressPercent   | `pnpm test`    | PASS   | 0/10       |
| Safety              | canUseArc, chain enforcement, address verification       | `pnpm test`    | PASS   | 0/16       |
| Presentation        | primitives, GoalArc, routes, forbidden content           | `pnpm test`    | PASS   | 0/30       |
| Contract (Foundry)  | Full ArcVault Solidity suite                             | `forge test`   | PASS   | 0/218      |
| Chromium E2E        | 30 refreshes, 20 nav, 20 back/fwd                        | playwright-cli | PASS   | 0          |
| Responsive          | 8 viewport sizes + zoom 125%                             | playwright-cli | PASS   | 0 overflow |
| Deploy (blue/green) | 5 cycles, 100+100 HTTP, 12 chunks                        | deploy-web.sh  | PASS   | 0 failures |
| Secret scan         | git diff, bundle, .env                                   | grep           | PASS   | 0 secrets  |
| Solidity integrity  | hash comparison                                          | sha256sum      | PASS   | unchanged  |

**Total: 136 frontend + 218 Foundry = 354 tests passed, 0 failed**
