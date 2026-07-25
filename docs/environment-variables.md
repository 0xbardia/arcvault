# Environment variables

The root `.env.example` is the only authoritative template. Copy it to `apps/web/.env.local` for Next.js; local environment files are ignored by Git. The frontend fails closed when live Arc configuration is missing or invalid.

## Public frontend values

Variables beginning with `NEXT_PUBLIC_` are bundled into browser code and are never secret.

| Variable                                | Purpose                         | Phase 2 behavior                                       |
| --------------------------------------- | ------------------------------- | ------------------------------------------------------ |
| `NEXT_PUBLIC_APP_NAME`                  | Display name                    | Safe default is ArcVault.                              |
| `NEXT_PUBLIC_APP_URL`                   | Canonical frontend URL          | Optional; use a deployment URL or leave blank locally. |
| `NEXT_PUBLIC_ARC_CHAIN_ID`              | Verified target chain integer   | Blank disables Web3.                                   |
| `NEXT_PUBLIC_ARC_CHAIN_NAME`            | Verified target chain name      | Blank disables Web3.                                   |
| `NEXT_PUBLIC_ARC_RPC_URL`               | Public RPC endpoint             | Blank disables Web3; never embed credentials.          |
| `NEXT_PUBLIC_ARC_EXPLORER_URL`          | Public explorer base URL        | Blank disables Web3.                                   |
| `NEXT_PUBLIC_ARC_NATIVE_CURRENCY_*`     | Verified name, symbol, decimals | Blank disables Web3; no values are invented.           |
| `NEXT_PUBLIC_ARC_USDC_ADDRESS`          | Official verified USDC address  | Blank disables Web3.                                   |
| `NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS` | Verified ArcVault deployment    | Public deployed testnet address.                       |

Configuration is accepted only when all required chain/deployment fields are syntactically valid. Syntax validation is not proof of authenticity; deployment review must verify authoritative sources.

## Private deployment values

`DEPLOYER_PRIVATE_KEY`, `OWNER_ADDRESS`, `GUARDIAN_ADDRESS`, `TREASURY_ADDRESS`, and `PLATFORM_FEE_USDC` are deployment-script values. They are not read by the frontend. The private key must never use a `NEXT_PUBLIC_` prefix, enter frontend code, appear in logs, or be committed.

Use separate local values for development, testnet, and production. Do not copy production credentials into Vercel preview environments.
