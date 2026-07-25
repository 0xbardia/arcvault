# Project structure

| Path                 | Responsibility                                            | Phase boundary                                       |
| -------------------- | --------------------------------------------------------- | ---------------------------------------------------- |
| `apps/web`           | Next.js App Router product UI and wallet integration      | Arc Testnet MVP frontend.                            |
| `contracts`          | Foundry, OpenZeppelin, ArcVault source, tests, deployment | Testnet MVP contract and verification tooling.       |
| `packages/contracts` | Shared TypeScript boundary for reviewed artifacts         | Canonical ABI and deployment metadata.               |
| `docs`               | Approved product rules and engineering reports            | Phase 1 files are preserved verbatim.                |
| `.github/workflows`  | Secret-free quality gate                                  | No deployment jobs.                                  |
| `scripts`            | Reproducible ABI generation and deployment helpers        | Web server deployment helper is operational/private. |

Core financial operations remain contract-authoritative and backend-independent. No backend, database, authentication, analytics, or Docker service is required by the application. Production web-server operations are outside the public application source boundary.
