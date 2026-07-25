# GitHub publication blocker re-audit

Date: 2026-07-23

## Result

The confirmed P0 remediation changes are functionally safe. Historical evidence
was sanitized in the follow-up history-sanitization pass.

## Verified remediations

- Production dependency audit: 0 critical, 0 high, 0 moderate, 0 low.
- Next.js upgraded from 16.2.10 to 16.2.11.
- Sharp override is pinned to 0.35.0; frozen install succeeds.
- Public `.env.example` no longer contains the operational server address.
- Deployment helper `scripts/deploy-web.sh` is removed from tracked scope.
- PM2 ecosystem configuration is untracked and ignored; the local runtime copy
  remains present and was not modified.
- Exact duplicate ABI evidence copy removed. Canonical ABI remains
  `packages/contracts/src/abi/ArcVault.json` with hash
  `fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50`.
- Exact duplicate final screenshot sets removed.
- `.gitattributes` added and `.gitignore` expanded for generated/runtime files.
- The two pre-existing live baseline screenshots remain ignored and untracked.
- `apple-design.md` remains ignored and untracked; it is not publication scope.

## Remaining publication findings

Retained historical reports and evidence no longer disclose repository paths,
server addresses, process-manager names or reverse-proxy topology. Loopback
defaults in source tests are local development configuration.

## Integrity

- Solidity source hashes unchanged from baseline.
- Canonical ABI hash unchanged from baseline.
- No deployment or transaction was performed.
- No PM2/Nginx runtime configuration was changed.
