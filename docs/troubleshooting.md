# Troubleshooting

## Wallet and network

- **Wallet not detected:** install or unlock a compatible injected browser wallet, then connect manually.
- **Wrong network:** use `Switch to Arc Testnet`. Writes remain disabled until chain ID `5042002` is active.
- **Insufficient Testnet USDC:** obtain testnet funds from an approved source; never use mainnet assets.
- **Insufficient gas:** Arc Testnet uses its configured gas token; ensure the wallet has enough testnet gas.

## Transactions

- **Approval pending:** wait for the receipt before starting the deposit; approval and deposit are separate transactions.
- **Rejected:** the UI keeps the action recoverable. Review the wallet reason and retry only when appropriate.
- **Submitted but pending:** keep the wallet open and wait for RPC confirmation; do not duplicate blindly.
- **Stale data:** refresh reads after confirmation. The contract is authoritative.

## RPC and activity

RPC outages can prevent reads, activity history or receipt confirmation. Retry later and verify the transaction on ArcScan before resubmitting. Activity history depends on the RPC’s available event history.

## Development

- **Playwright browser missing:** install the project’s Chromium browser before running E2E tests.
- **Foundry dependency issue:** ensure Foundry is installed and the contract workspace dependencies are available; do not copy private deployment files.
- **Build cache issue:** stop the local development server and remove only the ignored build output before rebuilding.
