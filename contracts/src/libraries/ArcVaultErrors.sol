// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @title ArcVault custom errors.
/// @notice Custom errors are preferred over revert strings for gas and clarity. Each
///         error here is actively used by `ArcVault.sol`; there are no unused errors.
library ArcVaultErrors {
    // ---- Input validation -----------------------------------------------------------
    error ZeroAddress(); // A required address argument or role is the zero address.
    error InvalidDailyAmount(); // dailyAmount outside 0.01–10,000 USDC inclusive.
    error InvalidRequiredDays(); // requiredDays outside 2–365 inclusive.
    error InvalidCompletionWindow(); // windowDays not within [requiredDays, 730].
    error FeeExceedsMaximum(); // Fee above the immutable 1 USDC hard cap.
    error FeeMismatch(); // expectedFee != current platformFee (slippage guard).
    error ZeroAmount(); // A requested amount (recovery / fee withdrawal) is zero.

    // ---- Caller authorization -------------------------------------------------------
    error NotChallengeOwner(); // Caller does not own the referenced challenge.
    error Unauthorized(); // Caller may not toggle pause flags (not owner or guardian).
    error UnauthorizedTreasury(); // Caller is not the (pending) treasury.
    error UnauthorizedGuardian(); // Caller is not the pending guardian.

    // ---- Challenge state ------------------------------------------------------------
    error ActiveChallengeExists(); // Wallet already has a nonterminal challenge.
    error ChallengeNotFound(); // No challenge exists at this id.
    error ChallengeCompleted(); // Challenge is Completed; no further deposits allowed.
    error ChallengeClosed(); // Challenge is Closed (terminal); operation rejected.
    error ChallengeExpired(); // Active challenge is past its exclusive deadline.
    error AlreadyDepositedToday(); // A deposit was already credited this saving day.
    error NothingToWithdraw(); // Challenge has zero withdrawable principal.

    // ---- Pause -----------------------------------------------------------------------
    error CreationPaused(); // Challenge creation is currently blocked by a pause flag.
    error DepositsPaused(); // Daily deposits are currently blocked by the pause flag.
    error AlreadyPaused(); // The target pause flag is already set.
    error NotPaused(); // The target pause flag is already clear.

    // ---- Accounting / token ---------------------------------------------------------
    error InsufficientAccruedFees(); // Requested fee withdrawal exceeds accruedFees.
    error InsufficientSurplus(); // Requested surplus exceeds provable surplus.
    error InsufficientBalance(); // Requested recovery exceeds held balance.
    error TransferDeltaMismatch(); // Received/sent balance delta != expected amount.
    error CannotRecoverSupportedToken(); // usec recoverUnsupportedToken on official USDC.
    error NativeTokenNotAccepted(); // Native value sent through receive/fallback.
    error NativeTransferFailed(); // Native recovery transfer to treasury failed.
}
