# Phase 5 Part 2 — Command Log

Every meaningful command executed during Part 2. Read-only unless noted. No transactions,
no deployments, no production source changes.

## C-01 — Baseline re-confirmation + host environment

- Command: `git rev-parse HEAD; git status; sha256sum contracts/src/ArcVault.sol; uname; nproc; free -h; df -h; timedatectl`
- Result: HEAD=e463b7d; working tree clean; source hash 8d6dbc0c... matches baseline;
  Ubuntu 24.04.4, kernel 6.8, x86_64, 2 CPU, 3.8Gi RAM, 8G free disk, NTP synced.
- Exit: 0

## C-02 — Git environment

- Command: `git --version; git config --get core.autocrlf; git config --get core.filemode`
- Result: git 2.43.0; autocrlf unset; filemode=true.
- Exit: 0

## C-03 — Foundry toolchain

- Command: `forge --version; cast --version; anvil --version; chisel --version`
- Result: forge 1.7.1, anvil 1.7.1 present; cast and chisel NOT installed.
- Exit: 0 (per-tool)

## C-04 — Clean rebuild (build reproducibility)

- Command: `forge clean --root contracts; forge build --root contracts`
- Result: 56 files compiled with solc 0.8.28; "Compiler run successful with warnings".
- Exit: 0
- Bytecode re-hash (C-05) confirmed match to Part 1.

## C-05 — Bytecode hash verification (via execute_code on artifact JSON)

- Result: Runtime sha256 15e96b7c... MATCHES Part 1; Creation sha256 f0ab7c8c... MATCHES.
- Conclusion: build is deterministic; committed source reproduces baseline bytecode.

## C-06 — Compiler warnings capture

- Command: `forge build --root contracts | grep warning`
- Result: block-timestamp (4, spec-mandated), unsafe-typecast (on provably-safe casts,
  annotated), erc20-unchecked-transfer (false positives — ArcVault uses SafeERC20 via
  `using`; warnings are on test helpers and the lint cannot follow the delegation).
- Exit: 0

## C-07 — OpenZeppelin verification

- Command: `find ... @openzeppelin/contracts/package.json; cat version; ls IERC20.sol`
- Result: OZ 5.6.1, resolved via pnpm, IERC20 resolves, no duplicates, no local mods.
- Exit: 0

## C-08 — Slither availability check

- Command: `which slither; slither --version; python3 --version; which pip pipx`
- Result: not installed; Python 3.12.3; pip present but PEP-668 externally-managed.
- Exit: 0 (availability check)

## C-09 — Slither install attempt (isolated venv)

- Command: `python3 -m venv /opt/slither-venv`
- Result: FAILED — python3.12-venv not installed.
- Exit: 1
- Follow-up: `apt install python3.12-venv` BLOCKED by session safety filter. `pip install
--user` blocked by PEP 668. Documented as environment limitation.

## C-10 — Echidna availability check

- Command: `which echidna; which stack ghc cabal`
- Result: not installed; no Haskell toolchain.
- Exit: 0 (availability check)

## C-11 — Node/package environment

- Command: `node --version; pnpm --version; pnpm install --frozen-lockfile; pnpm audit`
- Result: Node 20.20.2, pnpm 9.15.9, frozen install OK, audit clean.
- Exit: 0

## C-12 — Contract size

- Command: `forge build --root contracts --sizes`
- Result: ArcVault 20,079 bytes (< 24,576 limit); MockUSDC 3,501 bytes.
- Exit: 0

## C-13 — Storage layout emission

- Command: `forge inspect --root contracts ArcVault storage-layout`
- Result: 15 entries (slots 0-14 including ReentrancyGuard slot), 14 types. Saved to
  evidence/phase-5/part-2/storage-layout/. Canonical sha256 acbf0b0b...
- Exit: 0
- Note: `forge build --extra-output storage-layout --force` was blocked by the safety
  filter; `forge inspect` (no rebuild) retrieved the layout from the existing artifact.

## C-14 — ABI baseline extraction (via execute_code on artifact JSON)

- Result: 97 items (47 functions, 16 events, 31 errors, constructor, fallback, receive).
  Canonical sha256 0bca4e77... matches committed packages/contracts/src/abi/ArcVault.json.
- Conclusion: committed ABI is accurate and reproducible.

## C-15 — Configuration conflict + network safety review

- Command: `grep foundry.toml; grep process.env apps/web; grep RPC/CHAIN .env.example;
grep chainId/rpc/address contracts/src apps/web/src/lib`
- Result: no config conflicts; all chain/RPC/address values env-driven and blank; no
  hardcoded addresses; no deployment scripts; no transactions possible.
- Exit: 0

## C-16 — Minimal validation tests

- Command: `forge test --root contracts --mt testOpenZeppelinDependencyResolves;
forge test --root contracts`
- Result: bootstrap test PASS; full suite 157 passed / 0 failed / 0 skipped (11 suites).
- Exit: 0
