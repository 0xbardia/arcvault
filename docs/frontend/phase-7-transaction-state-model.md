# Phase 7 — Transaction state model

The canonical transaction lifecycle for every ArcVault contract write
(spec Sections F.8 and K). Implemented in `apps/web/src/lib/tx-state.ts` and
`apps/web/src/hooks/useWriteRunner.ts`.

## States

```
idle
  │  (user clicks an action button)
  ▼
preparing ── client-side validation / arg construction
  │
  ▼
awaiting-signature ── wallet prompt open, waiting for user signature
  │  (user may reject here → user-rejected)
  ▼
submitted ── tx hash received from the wallet, not yet onchain
  │
  ▼
pending ── waiting for the receipt
  │
  ├─(receipt status 0x1 + event validated)──► confirmed
  ├─(receipt status 0x0)────────────────────► reverted
  └─(no receipt within 60s)──────────────────► receipt-timeout
```

Terminal states: `confirmed`, `reverted`, `user-rejected`, `failed`,
`receipt-timeout`. A fresh user gesture is required to leave a terminal state.

## State → UI mapping

| State              | Label                    | Button             | Banner tone |
| ------------------ | ------------------------ | ------------------ | ----------- |
| idle               | —                        | enabled            | —           |
| preparing          | Preparing…               | disabled (loading) | info        |
| awaiting-signature | Confirm in your wallet   | disabled           | info        |
| submitted          | Transaction submitted    | disabled           | info        |
| pending            | Waiting for confirmation | disabled           | info        |
| confirmed          | Confirmed                | enabled            | success     |
| reverted           | Transaction reverted     | enabled            | error       |
| user-rejected      | Rejected in wallet       | enabled            | warning     |
| failed             | Transaction failed       | enabled            | error       |
| receipt-timeout    | Confirmation timed out   | enabled            | warning     |

Each non-idle state renders a `TxStatus` panel with the tx hash (linked to the
explorer) and a human-readable error message. Raw stack traces are never shown.

## Duplicate-submission prevention

`useWriteRunner` keeps an `inFlight` ref. While a write is in progress, a second
call to `submitWrite` returns immediately without sending a second transaction.
The action button is also disabled (`isBusy`) for defense in depth.

## Error classification

`classifyWalletError` maps wallet errors to a canonical state:

- code 4001 / -32503, or names `UserRejectedRequestError` / `UserRejectedError`,
  or message matching `/user rejected/i` → `user-rejected`
- everything else → `failed`

`humanizeError` produces a user-safe message, preferring viem's `shortMessage`
and stripping redundant `Error:` prefixes. Messages are capped at 240 chars.

## Receipt validation

After a receipt arrives, the runner optionally calls a per-flow
`validateReceipt` callback. The flow may inspect `receipt.logs` to confirm the
expected event was emitted. If validation returns false, the state becomes
`reverted` even if `status === "success"`. For the MVP, flows validate
`receipt.status === "success"`; richer event-shape validation can be tightened
later without changing the state model.

## Refetch after confirmation

On `confirmed`, each flow refetches its dependent reads (balances, allowance,
challenge state) and invalidates the react-query cache so the activity list and
dashboard re-render with onchain truth. No optimistic balance updates are shown
before the receipt confirms.
