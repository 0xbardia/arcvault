# ArcVault State Machine

This document is the normative state-transition companion to `product-specification.md`.

## Stored and effective states

Stored `ChallengeStatus`:

| Value | Meaning |
|---|---|
| `None` | ID has never been allocated. |
| `Active` | Challenge has principal and may accept eligible deposits. |
| `Completed` | Required deposit count reached; principal awaits withdrawal. |
| `Closed` | All principal was withdrawn; terminal. |

Stored `ClosureReason` is `None` until closure, then exactly one of `CompletedWithdrawal`, `EarlyExit`, or `ExpiredWithdrawal`.

`Expired` is an effective state, not an enum value:

`status == Active && block.timestamp >= deadline`

This prevents a keeper/finalize requirement and guarantees expiry cannot strand principal. “Failed” is not a status.

## Transition table

| Current stored state | Effective condition | Action | Next state | Accounting | Event(s) |
|---|---|---|---|---|---|
| None | Valid terms, no current challenge, intake open | Create and receive fee + first deposit | Active | Principal `+dailyAmount`; fees `+currentFee`; completed days `1` | `ChallengeCreated` |
| Active | Before deadline, new UTC day, intake open, not final deposit | Deposit exact daily amount | Active | Principal/liability `+dailyAmount`; completed days/streak update | `DailyDepositMade` |
| Active | Before deadline, new UTC day, final required deposit | Deposit exact daily amount | Completed | Same deposit update; active pointer retained | `DailyDepositMade`, `ChallengeCompleted` |
| Active | Before deadline | Withdraw all | Closed / EarlyExit | Principal/liability to zero; active pointer cleared | `ChallengeClosed`, `PrincipalWithdrawn` |
| Active | At/after deadline (derived expired) | Withdraw all | Closed / ExpiredWithdrawal | Principal/liability to zero; active pointer cleared | `ChallengeClosed`, `PrincipalWithdrawn` |
| Completed | Any time | Withdraw all | Closed / CompletedWithdrawal | Principal/liability to zero; active pointer cleared | `ChallengeClosed`, `PrincipalWithdrawn` |
| Closed | Any | Any challenge mutation | Closed | None | Revert; no event |

## Forbidden transitions

- None directly to Completed or Closed.
- Active/Completed to None.
- Completed to Active.
- Closed to any nonterminal state.
- Expired-effective Active to Completed.
- Any transition caused by admin, guardian, treasury, direct token transfer, frontend cache, or passage of time alone.

Passage of time changes only the effective expired view. Closure and token accounting always require the owner’s successful withdrawal transaction.

## Temporal rules

- `currentDay = floor(block.timestamp / 86,400)`.
- Creation sets `startDay = currentDay` and `lastDepositDay = currentDay`.
- `deadline = (startDay + windowDays) * 86,400`, exclusive.
- Deposit eligibility requires `currentDay != lastDepositDay` and `block.timestamp < deadline`.
- Since time cannot move backward under the accepted chain model, a later deposit has either `currentDay == lastDepositDay + 1` (continue streak) or greater (new streak of 1).
- Effective current streak is zero after `currentDay > lastDepositDay + 1` while Active. Completion preserves the achieved current streak until withdrawal. Any withdrawal stores current streak as zero; best streak remains the historical display value.

## Pause overlay

Pause is orthogonal to challenge state:

| Flag | Blocks | Does not block |
|---|---|---|
| `creationPaused` | `createChallenge` | Existing deposits, all withdrawals, reads |
| `depositsPaused` | `createChallenge`, `depositForToday` | All withdrawals, reads |
| Both | Creation and deposits | All withdrawals, reads |

No state transition grants a privileged role control over user principal.
