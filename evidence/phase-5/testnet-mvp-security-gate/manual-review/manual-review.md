# Manual Review — Testnet MVP Security Gate

## Production Solidity files reviewed

1. `contracts/src/ArcVault.sol` (694 lines) — main contract
2. `contracts/src/interfaces/IArcVault.sol` (136 lines) — reference interface (not inherited)
3. `contracts/src/libraries/ArcVaultTypes.sol` (72 lines) — enums + Challenge struct
4. `contracts/src/libraries/ArcVaultErrors.sol` (46 lines) — custom errors

All four files read in full. No other production Solidity exists (MockUSDC.sol and
ToolchainCheck.sol are test/dev only).

## Inherited contracts (external)

- `ReentrancyGuard` (OpenZeppelin 5.6.1) — provides `_status` guard, slot 0 storage.
- `IERC20`, `SafeERC20` — used via `using SafeERC20 for IERC20`.

## Architecture summary

ArcVault is a non-upgradeable ERC-20 holding contract for a self-custodial saving-habit
product. Users create time-bounded "challenges", deposit a fixed daily amount each UTC day,
and may withdraw 100% of recorded principal at any time with no fee, no penalty, and no
admin gate. The contract collects a bounded platform creation fee (separate from principal)
payable to a treasury role.

## Externally callable state-changing functions (16)

For each: authorized caller, input validation, state read/written, external calls, events,
reentrancy exposure, repeated-call behavior, zero-value behavior, timestamp behavior, pause
behavior, admin-abuse potential, effect on principal, effect on fees, failure behavior.

### 1. createChallenge(dailyAmount, requiredDays, windowDays, expectedFee)

- Authorized: any address with no active challenge.
- Validation: !creationPaused && !depositsPaused; no active challenge; dailyAmount in
  [MIN_DAILY_AMOUNT, MAX_DAILY_AMOUNT]; requiredDays in [2,365]; windowDays in
  [requiredDays, 730]; expectedFee == platformFee (slippage guard).
- State read: creationPaused, depositsPaused, activeChallengeOf[msg.sender], platformFee.
- State written: challenges[id] (full Challenge struct), nextChallengeId++, totalUserPrincipal
  += dailyAmount, accruedFees += fee, userChallengeIds.push, activeChallengeOf = id.
- External call: _pullExact(msg.sender, dailyAmount + fee) — SafeERC20.safeTransferFrom
  with balance-delta check.
- Event: ChallengeCreated.
- Reentrancy: nonReentrant guard + effects-before-interactions (accounting written before
  pull). SAFE.
- Repeated call: blocked by activeChallengeOf != 0 (one active per user).
- Zero value: dailyAmount < MIN_DAILY_AMOUNT reverts (MIN is 10_000 > 0).
- Timestamp: startDay = block.timestamp / DAY; deadline = (startDay + windowDays) * DAY.
- Pause: reverts if creationPaused OR depositsPaused.
- Admin abuse: owner can set platformFee (bounded by MAX_FEE) but cannot affect existing
  challenges; cannot redirect principal.
- Principal effect: +dailyAmount (user entitlement).
- Fee effect: +platformFee (accruedFees).
- Failure behavior: _pullExact delta check reverts the whole tx; accounting rolled back.

### 2. depositForToday(challengeId)

- Authorized: challenge owner only (c.owner == msg.sender).
- Validation: challenge exists; status == Active (else Completed/Closed revert);
  !depositsPaused; block.timestamp < deadline (exclusive); day != lastDepositDay.
- State read: challenges[id], depositsPaused.
- State written: c.principal += amount, c.completedDays++, streak logic, lastDepositDay,
  status → Completed if completedDays == requiredDays; totalUserPrincipal += amount.
- External call: _pullExact(msg.sender, amount).
- Events: DailyDepositMade; ChallengeCompleted if final deposit.
- Reentrancy: nonReentrant + CEI. SAFE.
- Repeated call: same-day reverts (AlreadyDepositedToday).
- Zero value: dailyAmount fixed per challenge, always > 0 (validated at creation).
- Timestamp: day = block.timestamp / DAY; streak reset if day > lastDepositDay + 1.
- Pause: reverts if depositsPaused.
- Admin abuse: none (owner/guardian cannot deposit for another user).
- Principal effect: +amount.
- Fee effect: none.
- Failure behavior: _pullExact reverts whole tx; no partial state.

### 3. withdrawAll(challengeId)

- Authorized: challenge owner only.
- Validation: challenge exists; status != Closed (terminal guard); principal > 0.
- State read: challenges[id].
- State written: c.principal = 0, c.currentStreak = 0, status = Closed, closureReason set,
  totalUserPrincipal -= amount, activeChallengeOf = 0.
- External call: _pushExact(msg.sender, amount) — SafeERC20.safeTransfer with delta check.
- Events: ChallengeClosed (before push), PrincipalWithdrawn (after push).
- Reentrancy: nonReentrant + CEI (principal zeroed and status terminal before push). SAFE.
- Repeated call: second call reverts ChallengeClosed (terminal).
- Zero value: principal == 0 reverts NothingToWithdraw.
- Timestamp: determines closureReason (EarlyExit vs ExpiredWithdrawal).
- Pause: NO pause check — withdrawal is always available (spec core promise).
- Admin abuse: none — owner/guardian/treasury are not the challenge owner and revert with
  NotChallengeOwner. No role can block or redirect withdrawal.
- Principal effect: -amount (user receives exactly their entitlement).
- Fee effect: none.
- Failure behavior: _pushExact delta check reverts whole tx; principal restored.

### 4. setPlatformFee(newFee)

- Authorized: owner only.
- Validation: newFee <= MAX_FEE.
- State written: platformFee = newFee.
- Event: PlatformFeeUpdated(oldFee, newFee).
- Does NOT affect existing challenges (spec §2.7). No principal/fee-liability change.

### 5-6. pauseCreation() / pauseDeposits()

- Authorized: owner OR guardian.
- Validation: not already paused.
- State written: creationPaused / depositsPaused = true.
- Event: CreationPauseChanged / DepositPauseChanged.
- Cannot block withdrawal (withdrawAll has no pause check).

### 7-8. unpauseCreation() / unpauseDeposits()

- Authorized: owner only (guardian cannot unpause — spec §4 separation).
- Validation: currently paused.
- State written: flag = false.
- Event emitted.

### 9-14. Two-step role transfers (begin/accept for owner/treasury/guardian)

- begin*: owner only; rejects address(0); sets pending*; emits *TransferStarted.
- accept*: caller must be pending*; sets role; clears pending*; emits *Transferred.
- Two-step prevents accidental single-tx hijack and wrong-recipient assignment.
- Role renunciation: owner can transfer to any address; users unaffected (withdrawal is
  self-custodial). Confirmed by testOwnerRenunciationDoesNotBrickWithdrawal.

### 15. withdrawPlatformFees(amount)

- Authorized: treasury only.
- Validation: amount > 0; amount <= accruedFees.
- State written: accruedFees -= amount (before push — CEI).
- External call: _pushExact(treasury, amount).
- Event: FeesWithdrawn.
- Reentrancy: nonReentrant + CEI. SAFE.
- Cannot touch principal (amount bounded by accruedFees, a separate counter).
- Recipient fixed to treasury — cannot be redirected.

### 16-18. Asset recovery (recoverUnsupportedToken / recoverSurplusUSDC / recoverForcedNative)

- Authorized: owner only; all nonReentrant.
- recoverUnsupportedToken: rejects supportedToken; bounded by held balance; sends to treasury.
- recoverSurplusUSDC: bounded by surplus = balance - totalUserPrincipal - accruedFees;
  CANNOT dip into liabilities. Sends to treasury.
- recoverForcedNative: bounded by address(this).balance; sends to treasury.
- Admin abuse: owner cannot recover to self (always treasury); cannot recover user principal
  (surplus check blocks it). Confirmed by testOwnerCannotDrainPrincipalViaSurplus.

## Views (read-only, no security surface)

getChallenge, effectiveStatus, effectiveCurrentStreak, currentDay, getUserChallengeIds,
userChallengeCount, contractAccounting — all view; no state mutation.

## Native handling

receive() and fallback() both revert NativeTokenNotAccepted. Forced native (via
selfdestruct) can arrive but is recoverable only via recoverForcedNative to treasury.

## Key security properties confirmed by manual review

1. **Principal separation**: totalUserPrincipal tracks only user deposits; accruedFees is a
   separate counter. No code path mixes them.
2. **CEI discipline**: every external transfer follows checks-effects-interactions; state is
   updated before any token transfer.
3. **Balance-delta checks**: _pullExact and _pushExact verify the contract balance changed by
   exactly the expected amount, rejecting fee-on-transfer and non-standard behavior.
4. **nonReentrant on all value-moving functions**: createChallenge, depositForToday,
   withdrawAll, withdrawPlatformFees, all three recovery functions.
5. **Withdrawal is unconditional**: no pause, no role, no time-lock blocks withdrawAll.
6. **Roles are narrowly scoped and two-step**: owner (admin), guardian (pause-only),
   treasury (fee-withdrawal-only). None can touch user principal.
7. **No arbitrary calls**: the contract makes no external calls except token transfers and
   the treasury native call. No call to user-controlled addresses with user-controlled data.
8. **Integer safety**: solc 0.8.28 checked arithmetic; all narrowing casts annotated and
   provably within bounds under immutable limits.
