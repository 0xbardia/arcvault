# Release process

This document describes a public repository release, not deployment.

1. Confirm a clean working tree and review the complete diff.
2. Run dependency audit, secret scan, typecheck, lint, frontend tests, build and Foundry checks.
3. Verify Solidity and canonical ABI hashes when contract files are unchanged.
4. Review README, security policy, screenshots and changelog.
5. Decide whether a version and tag are appropriate; obtain owner approval.
6. Prepare GitHub release notes with Testnet limitations and known risks.
7. Publish only after explicit approval; do not combine repository publication with deployment.

No automatic deployment is configured. Rollback means reverting the repository release or restoring the previously approved frontend artifact; contract deployments require a separate reviewed process.
