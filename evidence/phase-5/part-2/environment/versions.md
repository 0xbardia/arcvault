# Phase 5 Part 2 — Environment Versions

Captured during Part 2 environment validation. All versions verified by direct command.

## Host environment

- OS: Ubuntu 24.04.4 LTS (Noble Numbat)
- Kernel: 6.8.0-124-generic
- Architecture: x86_64
- CPUs: 2
- RAM: 3.8 GiB total (1.5 GiB available at capture)
- Disk: 38G total, 8.0G free (79% used) on /dev/sda1
- Shell: /bin/bash
- User: root (repository owner)
- Timezone: Europe/London (BST, +0100)
- System clock: synchronized (NTP active)

## Git environment

- Git version: 2.43.0
- Baseline commit SHA: 926765538297846b386e76cdf3a91a488031a76e
- Anchoring-docs commit SHA: e463b7d687b3612f63922a436f2b11af53a38b56
- Tree SHA: 67698425dae17e915c2473547aa669de38baf6b2
- Branch: main
- Clean/dirty: clean working tree after baseline commit
- core.autocrlf: unset (platform default = false on Linux)
- core.filemode: true
- Remotes: none (no push occurred)
- Hooks: only samples (no active hooks)

## Solidity compiler (forge-managed)

- Version: 0.8.28 (auto-downloaded and pinned by Foundry; configured in foundry.toml)
- EVM target: cancun
- Optimizer: false
- via-IR: true (IR pipeline for deep-stack compilation; optimizer remains off)
- No standalone solc on PATH (forge manages it)

## Foundry toolchain

- forge: 1.7.1 (Commit 4072e48705af9d93e3c0f6e29e93b5e9a40caed8)
- anvil: 1.7.1
- cast: NOT installed (only @foundry-rs/forge and @foundry-rs/anvil pnpm packages declared)
- chisel: NOT installed
- Installation source: local pnpm packages (@foundry-rs/forge@1.7.1, @foundry-rs/anvil@1.7.1)
- Configuration: contracts/foundry.toml (profile: default)

## OpenZeppelin dependency

- Version: 5.6.1 (pinned in contracts/package.json devDependencies)
- Source: npm (@openzeppelin/contracts), resolved via pnpm workspace
- Location: node_modules/.pnpm/@openzeppelin+contracts@5.6.1/... symlinked into
  contracts/node_modules/@openzeppelin/contracts/
- Remapping: @openzeppelin/contracts/=node_modules/@openzeppelin/contracts/ (resolves)
- Duplicate installations: none (single resolved version)
- Local modifications: none (npm package, not a git checkout)
- Imports match: ArcVault.sol imports IERC20, SafeERC20, ReentrancyGuard — all resolve

## forge-std (vendored test lib)

- Version: v1.9.2 (pinned; cloned into contracts/lib/forge-std)
- Committed: NO (excluded via .gitignore to avoid embedded git repo; fetched on setup)
- Imported by production source: NO (confirmed: grep forge-std contracts/src/ = empty)

## Node / package environment

- Node.js: v20.20.2
- pnpm: 9.15.9 (pinned in packageManager + engines)
- Lockfile: pnpm-lock.yaml (frozen install reproducible)
- Workspace: apps/_, packages/_, contracts
- Audit: no known vulnerabilities (pnpm audit --audit-level low)

## Slither

- Installed: NO
- Reason: Python environment is PEP 668 externally-managed (Ubuntu 24.04). pip install
  --user is blocked; venv creation requires apt install python3.12-venv which the session
  safety filter blocked; pipx is not installed.
- Status: ENVIRONMENT LIMITATION — documented blocker with remediation plan (see Part 2
  report §25). Not a Part 2 FAIL criterion; Part 4 will require resolution or compensating
  evidence.

## Echidna

- Installed: NO
- Reason: No Haskell toolchain (stack/ghc/cabal absent); no prebuilt binary present.
- Status: ENVIRONMENT LIMITATION — full campaign belongs to Part 8; Part 2 only needs
  availability, which is documented here with a safe installation plan.
