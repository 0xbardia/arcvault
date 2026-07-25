# Findings — Testnet MVP Security Gate

## Finding F-01: Fee-on-transfer withdrawal asymmetry (push-side)

**Severity**: INFORMATIONAL
**Status**: ACCEPTED (testnet-only; not a defect under the approved model)

### Description

`_pushExact` checks that the contract's OWN balance fell by exactly the expected amount. A
fee-on-transfer token that burns the fee FROM the sender (the contract) will cause the
contract balance to drop by the full amount, so the delta check PASSES — but the recipient
receives less than their entitled principal.

### Reproduction

Test: `testFeeOnTransferTokenOnWithdrawAsymmetry` (ArcVaultReentrancy.t.sol)
Setup: FeeOnTransferERC20 as supportedToken, 1% fee armed post-creation.
Result: Alice receives 990,000 instead of 1,000,000. Contract remains solvent.

### Why this is NOT a defect

1. The supported token is **immutable official USDC** (set at construction, never changeable).
   Official USDC does not charge transfer fees.
2. `_pullExact` correctly **blocks fee-on-transfer at deposit entry** — the delta check
   reverts if the received amount is less than requested. So no principal can enter the
   system through a fee-charging token.
3. The only way this asymmetry triggers is if USDC **starts charging fees post-deployment**,
   which would require a token contract migration + ArcVault redeployment. This is outside
   the testnet MVP threat model.

### Defense-in-depth note

The pull-side check (`_pullExact`) is strict and correct. The push-side check (`_pushExact`)
is asymmetric by design: it protects contract solvency (the contract never loses more than
expected) but does not protect the recipient's received amount. This is an acceptable
trade-off for a USDC-only vault and is standard in many OZ-based vaults.

No source fix is required or recommended for the testnet MVP. This is documented as an
accepted testnet-only limitation.

---

## No other findings

No Critical, High, Medium, or Low findings. The contract's security model is sound:

- Principal is fully separated from fees.
- Every value-moving function is nonReentrant and follows CEI.
- Balance-delta checks enforce exact token movements.
- Withdrawal is unconditional (no pause, no role gate).
- Roles are narrowly scoped and two-step; none can touch user principal.
- No arbitrary external calls.
- No integer overflow paths (solc 0.8.28 checked math + provably-safe casts).
