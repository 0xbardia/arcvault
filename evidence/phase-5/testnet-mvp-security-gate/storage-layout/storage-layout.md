# Final Storage Layout — Testnet MVP Security Gate

## Method

Extracted from fresh build artifact: contracts/out/ArcVault.sol/ArcVault.json .storageLayout
Normalized with jq (ignoring astId which is compiler-run-specific).

## Semantic comparison with Part 2 baseline

Result: SEMANTICALLY IDENTICAL (labels, slots, offsets, types all match).

The only differences are astId values and type-name suffixes that embed astId (e.g.,
t_struct(Challenge)46483 vs t_struct(Challenge)3015). These are compiler-internal AST node
IDs that shift when new test files are added to the compilation unit. They have zero impact
on the actual storage layout, ABI, or runtime behavior.

## Storage layout summary (14 entries, slots 0-13 + inherited ReentrancyGuard slot)

| Slot | Variable                        | Type      | Offset | Bytes        |
| ---- | ------------------------------- | --------- | ------ | ------------ |
| 0    | _status (ReentrancyGuard)       | uint256   | 0      | 32           |
| 1    | owner                           | address   | 0      | 20           |
| 2    | pendingOwner                    | address   | 0      | 20           |
| 3    | guardian                        | address   | 0      | 20           |
| 4    | pendingGuardian                 | address   | 0      | 20           |
| 5    | treasury                        | address   | 0      | 20           |
| 6    | pendingTreasury                 | address   | 0      | 20           |
| 7    | platformFee                     | uint256   | 0      | 32           |
| 8    | totalUserPrincipal              | uint256   | 0      | 32           |
| 9    | accruedFees                     | uint256   | 0      | 32           |
| 10   | creationPaused + depositsPaused | bool+bool | 0+1    | 1+1 (packed) |
| 11   | nextChallengeId                 | uint256   | 0      | 32           |
| 12   | challenges mapping              | mapping   | 0      | 32           |
| 13   | activeChallengeOf mapping       | mapping   | 0      | 32           |
| 14   | userChallengeIds mapping        | mapping   | 0      | 32           |

Challenge struct (4 slots per entry):

- slot+0: owner(160) + dailyAmount(96)
- slot+1: principal(128) + startDay(64) + lastDepositDay(64)
- slot+2: requiredDays(32) + completedDays(32) + currentStreak(32) + bestStreak(32) + createdAt(64) + deadline(64)
- slot+3: status(8) + closureReason(8)

No storage drift. No unexpected state variables.
