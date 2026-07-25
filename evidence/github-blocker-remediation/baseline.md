# GitHub Blocker Remediation Baseline

Date: 2026-07-23

- Working directory: `<repository-root>`
- Branch: `main`
- HEAD: `bd9d8eb70a1e474a9e9dc100c373ec9f59de1677`
- Tracked files: 372
- Tracked changes: none
- Staged changes: none
- Pre-existing local files were ignored and excluded from public evidence.
- Ignored runtime/build areas: `node_modules/`, `apps/web/.next/`, `apps/web/test-results/`, `contracts/out/`, `contracts/cache/`, `contracts/broadcast/`, `contracts/lib/`, `.playwright-cli/`
- Node: 20.20.2
- pnpm: 9.15.9
- Next.js: 16.2.10
- Sharp: 0.34.5 (transitive through Next.js)
- Frontend tests at audit baseline: 49 tests in the current web suite
- Contract tests at audit baseline: 218 tests, 0 failed, 0 skipped
- Current production build ID: `4b3rYxOF2cDfnGImraAkKfcdc`
- Canonical ABI: `packages/contracts/src/abi/ArcVault.json`
- Canonical ABI SHA-256: `fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50`
- Solidity source hashes:
  - `contracts/src/ArcVault.sol`: `8d6dbc0c53f9b51502b1f238daa141a7cddc94eb646f1e2332c30a5562d16ddc`
  - `contracts/src/interfaces/IArcVault.sol`: `43efe14a03d8b173d16c4de36d6545352423d0acac97fde8d59c6dbd64e288c8`
  - `contracts/src/libraries/ArcVaultErrors.sol`: `25f73a539122d911e2bf0f3a7798e0bada299745f098e5e0be66a645dd40edea`
  - `contracts/src/libraries/ArcVaultTypes.sol`: `19bdfca07d9a4c2055004acb364300baff835854364d94fd06bdc5358c820d55`

The real `.env` and local `.env` files were not read.
