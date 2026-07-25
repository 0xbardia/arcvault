# ArcVault architecture

ArcVault is a client-led dApp. The browser reads public chain state through Arc Testnet RPC and asks the connected injected wallet to sign writes. There is no backend balance authority and no private-key custody.

```mermaid
flowchart LR
  User[User] --> Web[Next.js browser app]
  Web --> Wallet[Injected EIP-1193 wallet]
  Web --> W[wagmi / viem]
  W --> RPC[Arc Testnet RPC]
  RPC --> Vault[ArcVault]
  RPC --> Token[Official USDC]
  Web --> Explorer[ArcScan]
```

## Repository boundaries

- `apps/web`: presentation, wallet boundary, public configuration and read/write orchestration.
- `contracts/src`: Solidity source.
- `contracts/test`: Foundry unit, fuzz, invariant and security tests.
- `packages/contracts`: canonical ABI and public deployment metadata.

## Read flow

The frontend validates public Arc configuration, checks the active wallet chain and bytecode availability, then reads balances, allowance, challenge state and activity. RPC failures are represented as recoverable UI states; the contract remains authoritative.

## Write flow

```mermaid
sequenceDiagram
  participant U as User
  participant A as ArcVault UI
  participant W as Wallet
  participant C as Arc Testnet
  U->>A: Choose action
  A->>A: Validate Arc chain and contract configuration
  A->>W: Request approval or contract transaction
  W->>U: Show transaction for confirmation
  U->>W: Confirm or reject
  W->>C: Submit signed transaction
  C-->>A: Receipt and updated state
```

Approval and deposit are separate transactions. Confirmed state is based on receipts, not merely a submitted hash. BigInt values are normalized at the UI boundary without floating-point arithmetic.

## Contract boundary

The deployed ArcVault address and official USDC address are recorded in `packages/contracts/src/index.ts`. The ABI consumed by the frontend is generated into `packages/contracts/src/abi/ArcVault.json`. Contract behavior and invariants are documented in [contract architecture](contract-architecture.md) and [the threat model](threat-model.md).

Production operations are intentionally outside this public architecture document.
