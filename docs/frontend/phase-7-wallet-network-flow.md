# Phase 7 — Wallet & network flow

Documents the wallet connection and network handling behavior (spec Section D).

## Connection

- The app **never** triggers a wallet prompt on page load. Connection is
  initiated only by an explicit user click on "Connect wallet".
- The connect handler prefers an injected connector and falls back to the first
  available connector from wagmi.
- If no wallet is detected, a human-readable error is shown ("No wallet found.
  Install a wallet extension to connect.").

## Connection status

The UI surfaces:

- connected address (shortened, `0x1234…abcd`), with the full address in a `title`
- connection status (disconnected / connecting / connected / reconnecting)
- current network (chain name + chain id) when on Arc Testnet
- a "Wrong network" badge + "Switch to Arc Testnet" action when on another chain
- a disconnect control

## Network handling

`useEnsureArcTestnet` switches the wallet to Arc Testnet (chain id 5042002). If
the wallet does not know the chain (error 4902 / ChainNotConfiguredError), it
adds the chain with the official metadata:

- chain id: 5042002
- chain name: Arc Testnet
- RPC: https://rpc.testnet.arc.network
- explorer: https://testnet.arcscan.app
- native currency: USDC, 18 decimals

## Error handling

- **Wallet unavailable**: connect throws; UI shows the message.
- **User rejects connection**: surfaced as a warning; no retry loop.
- **User rejects network switch**: surfaced as a warning; no automatic retry.
- **Account changed**: wagmi's `useAccount` reactivity invalidates dependent
  reads; the tx state machine resets on account/chain change.
- **Chain changed**: `useChainId` reactivity re-evaluates the wrong-network guard.
- **Disconnected provider**: `useAccount().status` reflects disconnected; the
  dashboard returns to the disconnected state.

## Write-gate (fail-closed)

Every write button is disabled unless ALL hold:

1. wallet connected
2. active chain = 5042002
3. `resolveVault().ok === true`
4. sufficient allowance already confirmed (or the user is in the approval step)

No write can be constructed when these fail. This is enforced in `useWriteRunner`
and the per-flow `canAct` flags.

## Duplicate-prompt prevention

- Connect is a single click handler; wagmi dedupes concurrent requests.
- Network switch is a single click handler.
- No `useEffect` triggers a connect or switch prompt; all wallet interactions are
  user-gesture-bound.
