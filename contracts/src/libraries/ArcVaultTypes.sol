// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @title ArcVault data types.
/// @notice Implementation-neutral challenge model and status enums. See the approved
///         Phase 1 specification (`docs/product-specification.md` section 6) for the
///         normative field-by-field meaning. Integer widths are chosen so every
///         narrowing cast is provably safe under the immutable product limits:
///           dailyAmount <= 10_000_000_000 (< 2^34)        -> uint96
///           principal   <= dailyAmount * 365 (~3.65e12)   -> uint128
///           day index   / timestamps (< 2^64 for eons)    -> uint64
///           counts/streaks (<= 730)                        -> uint32
library ArcVaultTypes {
    /// @dev Stored lifecycle status of a challenge. "Expired" is intentionally absent:
    ///      expiry is a *derived* view of `Active` once `block.timestamp >= deadline`
    ///      (Phase 1 §2.5). This keeps expiry from stranding principal behind a keeper.
    enum ChallengeStatus {
        None, // ID has never been allocated.
        Active, // Has principal and may accept eligible deposits.
        Completed, // Required deposit count reached; principal awaits withdrawal.
        Closed // All principal withdrawn; terminal.
    }

    /// @dev Closure reason, recorded exactly once when a challenge becomes Closed.
    enum ClosureReason {
        None, // Not closed.
        CompletedWithdrawal, // Withdrawal from a Completed challenge.
        EarlyExit, // Withdrawal from Active before the deadline.
        ExpiredWithdrawal // Withdrawal from a derived-expired Active challenge.
    }

    /// @dev Effective status surfaced to the frontend via `effectiveStatus`, including
    ///      the derived `Expired` view that has no stored enum counterpart.
    enum EffectiveStatus {
        None,
        Active,
        Expired,
        Completed,
        Closed
    }

    /// @dev Asset class reported by `AssetRecovered` recovery events.
    enum AssetClass {
        UnsupportedToken,
        SurplusUSDC,
        Native
    }

    /// @notice All per-challenge state. Storage packing yields four 32-byte slots:
    ///         slot1: owner(160) + dailyAmount(96)
    ///         slot2: principal(128) + startDay(64) + lastDepositDay(64)
    ///         slot3: requiredDays(32) + completedDays(32) + currentStreak(32)
    ///                + bestStreak(32) + createdAt(64) + deadline(64)
    ///         slot4: status(8) + closureReason(8)
    ///         `windowDays` is intentionally not stored: it is fully derivable from
    ///         `startDay` and `deadline` and is emitted in `ChallengeCreated`.
    struct Challenge {
        address owner;
        uint96 dailyAmount;
        uint128 principal;
        uint64 startDay;
        uint64 lastDepositDay;
        uint32 requiredDays;
        uint32 completedDays;
        uint32 currentStreak;
        uint32 bestStreak;
        uint64 createdAt;
        uint64 deadline;
        ChallengeStatus status;
        ClosureReason closureReason;
    }
}
