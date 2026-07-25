# ArcVault Contract Architecture

Status: Phase 4 — Smart Contract Core. **Not deployed. Not audited. Not production-ready.**

This document describes the architecture of the ArcVault MVP smart contract. It is the
engineering companion to the approved product specification (`docs/product-specification.md`),
which remains the normative source of truth for behavior.

## Purpose

ArcVault is a self-custodial onchain saving-habit vault. A wallet owner creates a
time-bounded challenge with a fixed daily USDC deposit amount, then deposits once per UTC
day until the required day count is reached. The central, unconditional promise: **the
challenge owner can withdraw 100% of recorded principal at any time, with no fee, no
penalty, no admin approval, and no pause that can block exit.**

ArcVault is not an investment, yield, staking, lending, escrow, or reward product. There
is no partial withdrawal in the MVP.

## File layout

```
contracts/
├── foundry.toml                      # solc 0.8.28, via_ir, optimizer=false
├── src/
│   ├── ArcVault.sol                  # the contract (single primary file)
│   ├── interfaces/IArcVault.sol      # curated reference interface + events
│   └── libraries/
│       ├── ArcVaultTypes.sol         # Challenge struct + status/reason enums
│       └── ArcVaultErrors.sol        # custom errors (all actively used)
├── test/
│   ├── ArcVaultTestBase.sol          # shared fixtures + helpers
│   ├── mocks/MockUSDC.sol            # 6-decimal test-only token
│   └── unit/                         # 9 focused unit-test files (157 tests)
└── lib/forge-std/                    # Foundry test stdlib (v1.9.2)
```

The contract is intentionally a single primary file (`ArcVault.sol`). Supporting files
exist only where they reduce real complexity: types and errors are grouped for readability
and reuse; the interface is a human-readable reference (the contract does not inherit it,
to keep the ABI authoritative from compilation).

## Inheritance and dependencies

- `ReentrancyGuard` (OpenZeppelin 5.6.1) — applied to every token-moving function.
- `SafeERC20` (OpenZeppelin) — applied via `using` to the `IERC20` supported token.
- `IERC20` (OpenZeppelin) — the only token interface used.
- No upgradeable contracts, no proxies, no `delegatecall`, no assembly.

## Roles

Three narrowly scoped roles, all two-step transferable, all required to be distinct at
construction (production SHOULD be distinct multisigs):

| Role                     | Can                                                                                         | Cannot                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `owner` (admin)          | set fee within cap; pause/unpause; begin role transfers; recover surplus/unsupported assets | touch user principal; withdraw fees; redirect withdrawals; change immutable token/caps |
| `guardian`               | pause creation and deposits                                                                 | unpause; alter any setting; touch any funds                                            |
| `treasury`               | withdraw accrued platform fees to itself                                                    | withdraw principal/surplus; alter any setting                                          |
| challenge `owner` (user) | create/deposit/withdraw own challenge                                                       | operate another's challenge; redirect recipient; partial withdraw                      |

## Challenge state machine

Stored `ChallengeStatus` is deliberately small: `None`, `Active`, `Completed`, `Closed`.
**Expiry is not a stored status** — it is a derived view of `Active` once
`block.timestamp >= deadline`. This is the key design choice that prevents a keeper from
ever stranding principal behind an unprocessed "expired" transition.

```
None ──createChallenge──▶ Active ──final deposit──▶ Completed ──withdrawAll──▶ Closed
                            │                         │
                            ├──withdrawAll (before deadline)──▶ Closed / EarlyExit
                            │
                            └──withdrawAll (at/after deadline)──▶ Closed / ExpiredWithdrawal
```

Closure reason (`EarlyExit`, `CompletedWithdrawal`, `ExpiredWithdrawal`) is stored exactly
once at closure. Terminal states (`Closed`) can never return to `Active` or `Completed`.

## Saving-day model

```
currentDay   = block.timestamp / 1 days
startDay     = currentDay at creation
deadline     = (startDay + windowDays) * 1 days   (exclusive)
```

One accepted deposit per `currentDay` per challenge. The accepted day is the day of the
confirmed block, not submission time. No tolerance is added (tolerance would create
overlapping days). Validator timestamp manipulation within protocol bounds is the accepted
residual risk (see threat-model row 20) — this is why the compiler emits `block-timestamp`
warnings that are documented and intentional.

Streak accounting is constant-time: `day == lastDepositDay + 1` increments the streak; any
larger gap resets it to 1. No calendar iteration. The effective current streak (view) is
zero after a missed day without an eager storage write.

## Accounting model

Two independent liability counters, always backed by token balance:

```
totalUserPrincipal   = sum of all non-withdrawn challenge principals
accruedFees          = sum of unwithdrawn platform creation fees

Invariant (after every ArcVault-controlled token movement):
    supportedTokenBalance >= totalUserPrincipal + accruedFees
```

Every token movement is **balance-delta-checked**: `_pullExact` and `_pushExact` verify the
contract's token balance changed by exactly the expected amount, reverting
`TransferDeltaMismatch` on any deviation (fee-on-transfer, rebasing, or nonconforming
behavior).

Principal and fees never mix. A fee update affects only future creations; existing
challenges and liabilities are immutable after creation.

## Token model

One official USDC token, immutable at construction (zero-address rejected). Six decimals
assumed. Fee-on-transfer, rebasing, callback-dependent, and arbitrary ERC-20 tokens are
unsupported. `receive`/`fallback` revert normal native sends; forced native (via
selfdestruct) is recoverable to treasury without affecting USDC accounting.

## Checks-Effects-Interactions

Every external token movement follows CEI: validate → cache → zero/update state → reduce
liabilities → update status → emit → transfer. `nonReentrant` is applied to all
token-moving functions but is not the sole defense; state is always terminal before the
external call so a failed transfer reverts the entire transaction and restores accounting.

## Known limitations

- Not audited and not deployed. Full fuzz/invariant/security gating belongs to Phase 5.
- The `block.timestamp` saving-day model accepts validator timestamp influence within
  protocol bounds (documented residual risk).
- USDC issuer-level freezing/blacklisting can block transfers beyond ArcVault's control;
  ArcVault cannot and will not attempt to bypass it.
- No partial withdrawal, no yield, no multi-token, no upgradeability (all explicit MVP
  non-goals per `docs/mvp-scope.md`).
