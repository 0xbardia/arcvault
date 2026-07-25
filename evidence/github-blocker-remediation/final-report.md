# GitHub publication blocker remediation report

## Verdict

GITHUB PUBLICATION BLOCKERS PARTIALLY RESOLVED

The dependency, configuration, deployment-tooling, duplicate-artifact and Git
hygiene blockers were remediated. Historical evidence was subsequently
sanitized in the history-sanitization pass.

## Baseline and commits

- Starting commit: `bd9d8eb70a1e474a9e9dc100c373ec9f59de1677`
- Remediation commits:
  - `9690168` dependency/security and duplicate operational artifact cleanup
  - `8ed712b` public configuration and repository hygiene
  - `439820e` current MVP documentation reconciliation
- No push, tag, release, deployment, transaction or contract redeployment.

## Dependency remediation

- Next.js: 16.2.10 → 16.2.11.
- Sharp: inherited 0.34.5 advisory path pinned to 0.35.0 via the root override.
- Before: 5 high and 5 moderate production findings.
- After: 0 critical, 0 high, 0 moderate, 0 low (`pnpm audit --prod`).
- Frozen install succeeded.

## Publication-scope changes

- Removed tracked `scripts/deploy-web.sh`, which exposed repository paths,
  Nginx paths, PM2 names and blue/green internal ports. The active local copy
  was not used or modified by this remediation.
- Removed the duplicate phase-5 ABI copy; canonical machine-consumed ABI is
  `packages/contracts/src/abi/ArcVault.json`.
- Removed 17 exact duplicate final screenshot artifacts.
- Untracked and ignored `apps/web/ecosystem.config.cjs`; its local runtime copy
  remains intact and was not modified.
- Added `.gitattributes` and expanded `.gitignore` for env files, build output,
  browser artifacts, logs, PM2 state, wallet artifacts and temporary evidence.
- `apple-design.md` and pre-existing live baseline screenshots remain local,
  ignored and untracked.

## Documentation and configuration

Reconciled current README, development setup, environment, project structure,
contract, package and scripts documentation from bootstrap claims to the
certified Arc Testnet MVP. `.env.example` now uses a blank deployment URL and
contains no server IP. Test fixtures use safe example URLs.

## Validation

- Frontend typecheck: pass.
- ESLint: pass with zero warnings.
- Frontend unit tests: 18 files, 193 passed.
- Isolated production Playwright: 27 passed, 1 intentionally skipped because
  the connected-wallet fixture is unavailable in headless CI.
- Production build: pass on Next.js 16.2.11.
- Foundry tests: 218 passed, 0 failed, 0 skipped.
- OpenZeppelin resolution: pass.
- Solidity format check: pre-existing formatting differences remain; no format
  write was performed because this phase forbids unrelated Solidity churn.
- Solidity hashes unchanged; ABI hash unchanged.
- Bundle/config scans found no private deployment variable exposure.

The first Playwright run against port 3100 was rejected as evidence because the
already-running older PM2 build returned stale 500 chunk responses. PM2 was not
touched. The rebuilt production server was tested separately on port 3105 and
passed.

## Remaining blocker

Historical tracked reports/evidence were sanitized; remaining loopback defaults
are local test configuration, not deployment topology.

## Required next action

Sanitize or move the historical operational evidence, rerun the public-safety
audit, then create the separate README/governance/publication pack requested by
the later publication phase.

## Explicit non-changes

- Solidity behavior: NO CHANGE.
- ABI semantics: NO CHANGE.
- Wallet logic: NO CHANGE.
- Contract addresses: NO CHANGE.
- Contract redeployed: NO.
- Repository pushed: NO.
