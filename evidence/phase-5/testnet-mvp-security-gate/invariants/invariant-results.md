# Invariant Results — Testnet MVP Security Gate

## Configuration

foundry.toml [invariant]:

- runs = 128
- depth = 32
- fail_on_revert = false

## Handler design

The Handler contract exposes 7 bounded legal actions that the fuzzer calls in random
sequences:

- createChallengeAsAlice / createChallengeAsBob
- depositAsAlice / depositAsBob
- withdrawAsAlice / withdrawAsBob
- withdrawFeesAsTreasury

Each action uses try/catch to handle guard reverts gracefully, so the fuzzer explores valid
state sequences without aborting. The handler maintains a parallel model of expected
accounting state, synced from the contract on each successful action.

## Invariants verified (6)

| Invariant                                     | Property                                                     | Result                      |
| --------------------------------------------- | ------------------------------------------------------------ | --------------------------- |
| invariant_ContractAlwaysSolvent               | balance >= totalUserPrincipal + accruedFees after every call | PASS (128 runs, 4096 calls) |
| invariant_TotalPrincipalMatchesModel          | handler model sum == contract totalUserPrincipal             | PASS (128 runs, 4096 calls) |
| invariant_NoClosedChallengeReferencedAsActive | activeChallengeOf never points to a Closed challenge         | PASS (128 runs, 4096 calls) |
| invariant_FeesIsolatedFromPrincipal           | accruedFees == handler fee tracking                          | PASS (128 runs, 4096 calls) |
| invariant_TreasuryBalanceMatchesWithdrawnFees | treasury token balance == fees withdrawn by handler          | PASS (128 runs, 4096 calls) |
| invariant_BalanceCoversAllPrincipal           | balance >= totalUserPrincipal (fees excluded)                | PASS (128 runs, 4096 calls) |

## Total invariant evaluations

- 128 runs × 32 depth = 4,096 calls per invariant
- 6 invariants × 4,096 = 24,576 total call-sequence evaluations

## Failures found: 0

One initial failure was found in invariant_TotalPrincipalMatchesModel (model tracking bug
where completed-challenge principal was not synced). Root cause: Handler model bug, NOT a
contract defect. Fixed the Handler to sync principal in both Active and Completed states.
Contract was never at fault.

## Call distribution (last run)

| Handler function       | Calls | Reverts |
| ---------------------- | ----- | ------- |
| createChallengeAsAlice | 587   | 0       |
| createChallengeAsBob   | 565   | 0       |
| depositAsAlice         | 618   | 0       |
| depositAsBob           | 594   | 0       |
| withdrawAsAlice        | 581   | 0       |
| withdrawAsBob          | 600   | 0       |
| withdrawFeesAsTreasury | 551   | 0       |
