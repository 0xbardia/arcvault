# Phase 5 — Security Baseline Commit Manifest

Established by Stage 7 of the Baseline Recovery Gate. This manifest anchors the
reproducible security baseline for all subsequent Phase 5 parts.

## Repository identity

- **Repository path**: `<repository-root>`
- **Branch**: `main`
- **Baseline commit SHA**: `926765538297846b386e76cdf3a91a488031a76e`
- **Tree SHA**: `67698425dae17e915c2473547aa669de38baf6b2`
- **Commit message**: `chore(security): establish ArcVault Phase 5 baseline`
- **Commit timestamp**: `2026-07-21T17:32:42+01:00`
- **Author identity**: `ArcVault Security <security@arcvault.local>` (no real credentials)
- **Git status after commit**: clean working tree; 0 untracked non-ignored files; 0 staged
- **Remotes**: none (no push occurred; no remote created or modified)

## Remaining untracked / ignored files (all safe, all build output or vendored deps)

- `node_modules/`, `apps/web/node_modules/`, `contracts/node_modules/`,
  `packages/contracts/node_modules/` — pnpm dependencies (fetched on install)
- `contracts/lib/` — vendored forge-std clone (fetched at pinned v1.9.2 on setup; excluded
  to avoid embedding a nested git repository)
- `contracts/out/`, `contracts/cache/` — Foundry build output (regenerated on compile)
- `apps/web/.next/` — Next.js build output (regenerated on build)
- `apps/web/tsconfig.tsbuildinfo` — TypeScript incremental-build cache
- `.playwright-cli/` — Playwright CLI session artifacts

No real `.env` exists. Only `.env.example` (blank documented variable names) is committed.

## Production Solidity source list and SHA-256 hashes (verified vs Part 1)

| File                                         | SHA-256                                                            |
| -------------------------------------------- | ------------------------------------------------------------------ |
| `contracts/src/ArcVault.sol`                 | `8d6dbc0c53f9b51502b1f238daa141a7cddc94eb646f1e2332c30a5562d16ddc` |
| `contracts/src/libraries/ArcVaultTypes.sol`  | `19bdfca07d9a4c2055004acb364300baff83585436d94fd06bdc5358c820d55`  |
| `contracts/src/libraries/ArcVaultErrors.sol` | `25f73a539122d911e2bf0f3a7798e0bada299745f098e5e0be66a645dd40edea` |
| `contracts/src/interfaces/IArcVault.sol`     | `43efe14a03d8b173d16c4de36d6545352423d0acac97fde8d59c6dbd64e288c8` |
| `contracts/test/mocks/MockUSDC.sol`          | `3acf83730f0208f6a61606124e9be76d73cbf84cc432a7a5fb1cfc2a6dff58b8` |

All five hashes match the Part 1 baseline (`evidence/phase-5/part-1/baseline-plan/source-hashes.txt`)
exactly. No production Solidity drift occurred. The committed tree's `contracts/src/ArcVault.sol`
was independently re-hashed from `git show HEAD:` and matches.

## Test files (committed)

11 `.sol` test files: `ArcVaultTestBase.sol`, `ToolchainCheck.t.sol`,
`mocks/MockUSDC.sol`, and 9 unit suites under `contracts/test/unit/`.

## Foundry configuration

- **`contracts/foundry.toml` hash**: `809610a80ccc55b683de4168a9e9ef3dc1eed92ca028fbbfdb49147e134f198e`
- **Compiler version**: solc `0.8.28`
- **Optimizer**: `false`
- **via-IR**: `true`
- **EVM target**: `cancun`
- **Remappings**: `@openzeppelin/contracts/=node_modules/@openzeppelin/contracts/`,
  `forge-std/=lib/forge-std/src/`

## Dependency versions

- **OpenZeppelin Contracts**: `5.6.1` (pinned in `contracts/package.json`)
- **Foundry (forge/anvil)**: `1.7.1` (local `@foundry-rs` pnpm packages)
- **forge-std**: `v1.9.2` (vendored, fetched on setup; not committed)
- **pnpm**: `9.15.9`; **Node**: `20.20.2` (engines)

## Package manifest / lockfile hashes

- `package.json`: committed (root scripts + pnpm overrides)
- `pnpm-lock.yaml`: committed (frozen, reproducible install)
- `contracts/package.json`, `packages/contracts/package.json`, `apps/web/package.json`: committed

## ABI baseline

- **File**: `packages/contracts/src/abi/ArcVault.json`
- **SHA-256**: `fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50`
- **Items**: 97 (47 functions, 16 events, 31 errors, constructor, fallback, receive)
- Deterministically generated via `scripts/generate-abi.py` (`pnpm contracts:artifacts`).

## Bytecode hashes (from Phase 4 build artifact; Part 2 will re-verify by recompile)

- **Runtime (deployed) bytecode SHA-256**: `15e96b7c972d3a573ad067e6f4bbe60de460f3dac011dfbb96155b47ed08710f`
- **Creation (init) bytecode SHA-256**: `f0ab7c8c88aca7f21c03bb0d5889fe5bbe7f5e4732deb89b93cd2f08a47fb5a3`
- (Source: `contracts/out/ArcVault.sol/ArcVault.json`, excluded from commit; regenerated on build.)

## Known limitations

1. **forge-std is not committed** — it is a vendored clone fetched at pinned tag v1.9.2
   during setup (`git clone --depth 1 --branch v1.9.2 ...`). A fresh clone must re-run
   setup to obtain it before `forge test` works. This is standard Foundry practice and is
   documented in `.gitignore` and `docs/development-setup.md`.
2. **Bytecode hashes are from the Phase 4 build**, not re-verified from this commit yet.
   Part 2 will recompile from the committed source and confirm (or document any drift).
3. **Storage layout** is not in the default Foundry artifact; Part 2 will emit it via
   `forge build --extra-output storage-layout`.

## Confirmation

- No push occurred. No remote was created or modified.
- No secret was committed (staged secret scan clean; 131 files).
- No production Solidity behavior changed (hashes identical to Part 1).
- No destructive git command was run (no `reset --hard`, no `clean`, no history rewrite).
