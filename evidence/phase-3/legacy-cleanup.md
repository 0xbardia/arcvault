# Phase 3 — Legacy Cleanup

## Files removed (14 dead components)

All were only imported by each other or the dev-only design-system page.
No production route imported any of these files.

| File                                      | Reason                                                      |
| ----------------------------------------- | ----------------------------------------------------------- |
| components/dashboard/live-dashboard.tsx   | Old Phase 7 orchestrator, replaced by dashboard-shell.tsx   |
| components/dashboard/goal-detail.tsx      | Old Phase 1 goal display, replaced by goal-summary.tsx      |
| components/dashboard/activity-list.tsx    | Old activity list, replaced by activity-feed.tsx            |
| components/flows/create-goal-form.tsx     | Old create form, replaced by dashboard/create-goal-form.tsx |
| components/flows/deposit-flow.tsx         | Old deposit flow, replaced by dashboard/deposit-panel.tsx   |
| components/flows/withdraw-flow.tsx        | Old withdraw flow, replaced by dashboard/withdraw-panel.tsx |
| components/layout/site-header.tsx         | Old header, replaced by app-header.tsx                      |
| components/layout/site-footer.tsx         | Old footer, replaced by app-footer.tsx                      |
| components/wallet/wallet-button.tsx       | Old wallet button, replaced by wallet-control.tsx           |
| components/wallet/network-control.tsx     | Old network control, merged into wallet-control.tsx         |
| components/product/challenge.tsx          | Demo-only challenge components with hardcoded data          |
| components/product/financial.tsx          | Demo-only financial components with fake 125.00 USDC values |
| components/product/transaction-status.tsx | Demo-only transaction state showcase                        |
| components/ui/confirmation-dialog.tsx     | Demo-only dialog showcase                                   |

## Verification after removal

- TypeScript: PASS
- ESLint: PASS (--max-warnings=0)
- Tests: 136 passed
- Build: PASS
- Design-system page: simplified to dev-only stub (no legacy imports)
