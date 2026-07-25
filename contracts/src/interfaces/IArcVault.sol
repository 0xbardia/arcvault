// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ArcVaultTypes } from "../libraries/ArcVaultTypes.sol";

/// @title ArcVault reference interface.
/// @notice Curated external surface of the ArcVault contract for integrators and the
///         frontend. `ArcVault` does not inherit this interface; it is a human-readable
///         reference. The authoritative ABI is generated from the compiled contract.
///         Public state variables (supportedToken, owner, guardian, treasury,
///         platformFee, totalUserPrincipal, accruedFees, creationPaused, depositsPaused,
///         nextChallengeId, activeChallengeOf, and the MAX_* constants) are also part of
///         the ABI through their auto-generated getters and are omitted here for brevity.
interface IArcVault {
    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    /// @dev Emitted once after a successful atomic challenge creation. Establishes the
    ///      immutable terms and the separated first-principal + fee payment.
    event ChallengeCreated(
        uint256 indexed challengeId,
        address indexed owner,
        uint256 dailyAmount,
        uint256 requiredDays,
        uint32 windowDays,
        uint64 startDay,
        uint64 deadline,
        uint128 firstPrincipal,
        uint256 fee
    );

    /// @dev Emitted exactly once per successful post-creation deposit.
    event DailyDepositMade(
        uint256 indexed challengeId,
        address indexed owner,
        uint64 indexed dayIndex,
        uint128 amount,
        uint128 newPrincipal,
        uint32 completedDays,
        uint32 currentStreak,
        uint32 bestStreak
    );

    /// @dev Emitted in the final deposit transaction when completedDays reaches requiredDays.
    event ChallengeCompleted(
        uint256 indexed challengeId,
        address indexed owner,
        uint32 completedDays,
        uint64 completionTimestamp
    );

    /// @dev Emitted once before the external principal transfer on withdrawal. Revert of
    ///      the transfer rolls back this event.
    event ChallengeClosed(
        uint256 indexed challengeId,
        address indexed owner,
        ArcVaultTypes.ClosureReason reason,
        uint128 principalWithdrawn,
        uint64 timestamp
    );

    /// @dev Confirms the principal payment; pairs with the closure reason.
    event PrincipalWithdrawn(uint256 indexed challengeId, address indexed owner, uint128 amount);

    event CreationPauseChanged(address indexed actor, bool paused);
    event DepositPauseChanged(address indexed actor, bool paused);
    event PlatformFeeUpdated(address indexed actor, uint256 oldFee, uint256 newFee);
    event FeesWithdrawn(address indexed treasury, uint256 amount, uint256 remainingAccruedFees);

    event TreasuryTransferStarted(address indexed currentTreasury, address indexed pendingTreasury);
    event TreasuryTransferred(address indexed previousTreasury, address indexed newTreasury);
    event GuardianTransferStarted(address indexed currentGuardian, address indexed pendingGuardian);
    event GuardianTransferred(address indexed previousGuardian, address indexed newGuardian);

    /// @dev Audits forced-native, unsupported-token, or supported-token-surplus recovery.
    event AssetRecovered(
        address indexed token,
        address indexed treasury,
        uint256 amount,
        ArcVaultTypes.AssetClass assetClass
    );

    // -------------------------------------------------------------------------
    // State-changing functions
    // -------------------------------------------------------------------------

    function createChallenge(
        uint256 dailyAmount,
        uint256 requiredDays,
        uint32 windowDays,
        uint256 expectedFee
    ) external returns (uint256 challengeId);
    function depositForToday(uint256 challengeId) external;
    function withdrawAll(uint256 challengeId) external;

    function setPlatformFee(uint256 newFee) external;
    function pauseCreation() external;
    function pauseDeposits() external;
    function unpauseCreation() external;
    function unpauseDeposits() external;

    function beginTreasuryTransfer(address newTreasury) external;
    function acceptTreasury() external;
    function beginGuardianTransfer(address newGuardian) external;
    function acceptGuardian() external;

    function withdrawPlatformFees(uint256 amount) external;
    function recoverUnsupportedToken(address token, uint256 amount) external;
    function recoverSurplusUSDC(uint256 amount) external;
    function recoverForcedNative(uint256 amount) external;

    // -------------------------------------------------------------------------
    // Views
    // -------------------------------------------------------------------------

    function getChallenge(uint256 challengeId)
        external
        view
        returns (ArcVaultTypes.Challenge memory);
    function effectiveStatus(uint256 challengeId)
        external
        view
        returns (ArcVaultTypes.EffectiveStatus);
    function effectiveCurrentStreak(uint256 challengeId) external view returns (uint32);
    function currentDay() external view returns (uint64);
    function getUserChallengeIds(address user, uint256 cursor, uint256 limit)
        external
        view
        returns (uint256[] memory ids, uint256 nextCursor);
    function userChallengeCount(address user) external view returns (uint256);
    function contractAccounting()
        external
        view
        returns (uint256 tokenBalance, uint256 totalUserPrincipalValue, uint256 accruedFeesValue);
}
