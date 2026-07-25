# Wrong-network crash investigation

## Baseline

- Commit: `23f13353bbb36b5862b5db0bf6022bbdc407d577`
- Route: `/dashboard` on the certified deployment.
- Harness: EIP-6963 injected provider with an authorized account and active chain `1` (Ethereum)
- Historical screenshot evidence was excluded from public scope.

## Reproduction

The current deployed worktree did not reproduce a React crash: connection on chain 1 rendered the wrong-network state with no console warning or page error. It did, however, reproduce the underlying fail-open read defect: three requests were sent to `https://rpc.testnet.arc.network/` after the chain-1 wallet connected. The wallet provider received no `eth_sendTransaction` call.

The user-reported crash was reachable in the prior runtime because wallet/network state was read from configuration before connector state had settled. The current uncommitted runtime repair already replaced that assumption with `account.chainId ?? useChainId()` and removed render-time access to a wallet client's optional `chain`. This explains why the exact exception no longer reproduces in the live process while the unsafe sibling path remains.

## Root cause

`LiveDashboard` called Arc read hooks unconditionally at render time (`apps/web/src/components/dashboard/live-dashboard.tsx`, baseline lines 34–36). Those hooks enabled queries using only an address and static Arc configuration (`apps/web/src/hooks/useArcVaultReads.ts`, baseline lines 41–175). Wallet connection and chain correctness were not part of their enable conditions.

Consequences:

1. ArcVault/USDC reads began while the active wallet was on Ethereum.
2. Transitional connector states (account present while chain/client was absent) reached Arc-dependent hooks.
3. Stale Arc data could survive a mid-session chain change.
4. Components consuming an unsettled client/chain could throw instead of treating mismatch as normal state.

The defect is shared read gating, not an individual form. The correction must therefore disable every Arc read at the shared hooks until all three conditions hold: connected, wallet chain `5042002`, and valid configuration. Write safety remains enforced independently at submission.

## Captured browser result

- UI: stable wrong-network shell
- Console errors/warnings: 0
- React error boundary: not invoked
- Wallet writes: 0
- Arc RPC requests while wrong-chain: 3 (defect reproduced)
- Exact crashing line in the older runtime: no longer present in the deployed worktree; the remaining unsafe entry points are the unconditional hook calls above.
