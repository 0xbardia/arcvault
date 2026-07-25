# Pre-Deployment Regression — Phase 6

## Commands run

```
cd <repository-root>/contracts
forge build --sizes
forge test
```

## Result

```
Ran 16 test suites in 26.87s (43.68s CPU time):
218 tests passed, 0 failed, 0 skipped (218 total tests)
```

## Contract sizes

| Contract       | Runtime Size (B) | Initcode Size (B) | Runtime Margin (B)  |
| -------------- | ---------------- | ----------------- | ------------------- |
| ArcVault       | 20,079           | 21,502            | 4,497 under EIP-170 |
| ArcVaultErrors | 62               | 106               | 24,514              |
| ArcVaultTypes  | 62               | 106               | 24,514              |
| MockUSDC       | 3,501            | 4,502             | 21,075              |

## Artifact hashes (match Phase 5)

- Source: all 4 production files match Phase 5 SHA-256 exactly
- ABI: fcdc2747d1f5b8185dbb3117411216be9a3a4a90dcf3b21178196232209c0a50
- Runtime bytecode: 52e215fbed8d51be5b4b8d091f339f97c41c7e959fabe0ea4ce954b9582dcaaf (20,079 bytes)
- Creation bytecode: 54e8724ea7e57094efe2f4f2375cfc5ffe4f5a4a3b96b39b1532fafdcf9cad52 (21,502 bytes)

## Conclusion

Pre-deployment regression PASS. No test failed. No source drift. No ABI/storage drift.
Contract size well under EIP-170. Safe to deploy (pending wallet funding).
