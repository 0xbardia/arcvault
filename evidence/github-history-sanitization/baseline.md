# Historical evidence sanitization baseline

- Branch: `main`
- Starting HEAD: `df04160be69982bf98ceb8f0c4ec2847dcb3150d`
- Working tree at baseline: clean tracked tree; ignored local runtime artifacts remain ignored.
- Tracked files: 356
- Tracked evidence scope: phase-2, phase-3, phase-5, phase-6, phase-7, frontend-polish, dashboard-composition-upgrade, premium-frontend-upgrade and prior remediation evidence.
- Secret scan: no private keys, seed phrases, API tokens, bearer tokens or credentials found.
- Solidity hashes:
  - `ArcVault.sol`: `8d6dbc0c53f9b51502b1f238daa141a7cddc94eb646f1e2332c30a5562d16ddc`
  - `IArcVault.sol`: `43efe14a03d8b173d16c4de36d6545352423d0acac97fde8d59c6dbd64e288c8`
  - `ArcVaultErrors.sol`: `25f73a539122d911e2bf0f3a7798e0bada299745f098e5e0be66a645dd40edea`
  - `ArcVaultTypes.sol`: `19bdfca07d9a4c2055004acb364300baff835854364d94fd06bdc5358c820d55`
- Canonical ABI hash: `fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50`

The initial leakage scan found historical repository paths, deployment hosts,
loopback preview addresses, PM2/Nginx topology, and raw operational evidence.
Only historical documentation/evidence files are in scope for this pass.
