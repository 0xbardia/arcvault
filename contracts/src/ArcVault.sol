// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { IERC20 } from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import { SafeERC20 } from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import { ReentrancyGuard } from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import { ArcVaultTypes } from "./libraries/ArcVaultTypes.sol";
import { ArcVaultErrors } from "./libraries/ArcVaultErrors.sol";

using ArcVaultTypes for ArcVaultTypes.Challenge;

/// @title ArcVault — self-custodial onchain saving-habit vault (MVP).
/// @notice ArcVault holds deposited USDC for time-bounded daily-saving challenges. The
///         central promise is unconditional: a challenge owner can withdraw 100% of
///         recorded principal at any time, with no fee, no penalty, no admin approval,
///         and no pause that can block exit. See `docs/product-specification.md` for the
///         normative product rules; this contract implements only approved MVP behavior.
///
/// @dev SECURITY MODEL (read before review):
///      - One official USDC token, immutable at construction. No fee-on-transfer or
///        rebasing support; every token movement is balance-delta-checked.
///      - Principal and platform fees are accounted in separate counters
///        (`totalUserPrincipal`, `accruedFees`). The solvency invariant
///        `usdcBalance >= totalUserPrincipal + accruedFees` holds after every
///        ArcVault-controlled token movement.
///      - Three narrowly scoped roles: `owner` (admin), `guardian` (pause only),
///        `treasury` (fee withdrawal only). No role can touch user principal, redirect
///        a withdrawal, or block exit. All role changes are two-step.
///      - Expiry is a *derived* view of `Active` once `block.timestamp >= deadline`; it
///        is never a stored transition and can never strand principal behind a keeper.
///      - Not audited. Not deployed. No upgradeability. No arbitrary calls.
contract ArcVault is ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ---------------------------------------------------------------------
    // Immutable configuration
    // ---------------------------------------------------------------------

    /// @notice The single official USDC token accepted by this vault. Immutable.
    IERC20 public immutable supportedToken;

    // ---------------------------------------------------------------------
    // Immutable product limits (Phase 1 §2.1, §2.7). Altering requires a new
    // reviewed deployment, never an admin transaction.
    // ---------------------------------------------------------------------

    /// @notice Minimum daily amount: 0.01 USDC (10_000 base units at 6 decimals).
    uint256 public constant MIN_DAILY_AMOUNT = 10_000;
    /// @notice Maximum daily amount: 10_000 USDC (10_000_000_000 base units).
    uint256 public constant MAX_DAILY_AMOUNT = 10_000_000_000;
    /// @notice Minimum required saving days.
    uint32 public constant MIN_REQUIRED_DAYS = 2;
    /// @notice Maximum required saving days.
    uint32 public constant MAX_REQUIRED_DAYS = 365;
    /// @notice Maximum completion-window length in days.
    uint32 public constant MAX_WINDOW_DAYS = 730;
    /// @notice Hard cap on the platform creation fee: 1 USDC (1_000_000 base units).
    uint256 public constant MAX_FEE = 1_000_000;
    /// @notice One UTC day in seconds.
    uint64 public constant DAY = 1 days;
    /// @notice Maximum number of challenge IDs returned by a single paginated read.
    uint256 public constant MAX_PAGE_SIZE = 100;

    // ---------------------------------------------------------------------
    // Roles (two-step transfers). `owner` is the contract admin, distinct from
    // `Challenge.owner` which is the challenge creator / sole principal recipient.
    // ---------------------------------------------------------------------

    address public owner;
    address public pendingOwner;
    address public guardian;
    address public pendingGuardian;
    address public treasury;
    address public pendingTreasury;

    // ---------------------------------------------------------------------
    // Fee + accounting state
    // ---------------------------------------------------------------------

    /// @notice Current platform creation fee in USDC base units. Bounded by MAX_FEE.
    uint256 public platformFee;
    /// @notice Sum of all non-withdrawn challenge principals. A liability.
    uint256 public totalUserPrincipal;
    /// @notice Accrued but unwithdrawn platform fees. A liability payable to treasury.
    uint256 public accruedFees;

    // ---------------------------------------------------------------------
    // Pause flags (scoped; never gate withdrawal)
    // ---------------------------------------------------------------------

    bool public creationPaused;
    bool public depositsPaused;

    // ---------------------------------------------------------------------
    // Challenge storage
    // ---------------------------------------------------------------------

    /// @dev Monotonic challenge id allocator; starts at 1 so id 0 means "none".
    uint256 public nextChallengeId;
    mapping(uint256 => ArcVaultTypes.Challenge) private challenges;
    /// @dev Active or Completed challenge id per wallet; 0 means no nonterminal challenge.
    mapping(address => uint256) public activeChallengeOf;
    /// @dev Append-only per-wallet challenge id index for paginated history.
    mapping(address => uint256[]) private userChallengeIds;

    // ---------------------------------------------------------------------
    // Events
    // ---------------------------------------------------------------------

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
    event ChallengeCompleted(
        uint256 indexed challengeId,
        address indexed owner,
        uint32 completedDays,
        uint64 completionTimestamp
    );
    event ChallengeClosed(
        uint256 indexed challengeId,
        address indexed owner,
        ArcVaultTypes.ClosureReason reason,
        uint128 principalWithdrawn,
        uint64 timestamp
    );
    event PrincipalWithdrawn(uint256 indexed challengeId, address indexed owner, uint128 amount);
    event CreationPauseChanged(address indexed actor, bool paused);
    event DepositPauseChanged(address indexed actor, bool paused);
    event PlatformFeeUpdated(address indexed actor, uint256 oldFee, uint256 newFee);
    event FeesWithdrawn(address indexed treasury, uint256 amount, uint256 remainingAccruedFees);
    event OwnershipTransferStarted(address indexed currentOwner, address indexed pendingOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event TreasuryTransferStarted(address indexed currentTreasury, address indexed pendingTreasury);
    event TreasuryTransferred(address indexed previousTreasury, address indexed newTreasury);
    event GuardianTransferStarted(address indexed currentGuardian, address indexed pendingGuardian);
    event GuardianTransferred(address indexed previousGuardian, address indexed newGuardian);
    event AssetRecovered(
        address indexed token,
        address indexed treasury,
        uint256 amount,
        ArcVaultTypes.AssetClass assetClass
    );

    // ---------------------------------------------------------------------
    // Constructor
    // ---------------------------------------------------------------------

    /// @param supportedToken_ The official USDC token (non-zero, non-delegating).
    /// @param owner_          Contract admin (fee within cap, pauses, role transfers,
    ///                         recovery). Cannot touch user principal.
    /// @param guardian_       May pause creation/deposits only.
    /// @param treasury_       Sole recipient of accrued platform fees.
    /// @param initialFee      Initial creation fee; must be <= MAX_FEE.
    constructor(
        address supportedToken_,
        address owner_,
        address guardian_,
        address treasury_,
        uint256 initialFee
    ) {
        if (
            supportedToken_ == address(0) || owner_ == address(0) || guardian_ == address(0)
                || treasury_ == address(0)
        ) {
            revert ArcVaultErrors.ZeroAddress();
        }
        if (owner_ == guardian_ || owner_ == treasury_ || guardian_ == treasury_) {
            // Production roles SHOULD be distinct multisigs (spec §4). Rejecting
            // identical role addresses at construction enforces separation by code.
            revert ArcVaultErrors.ZeroAddress();
        }
        if (initialFee > MAX_FEE) revert ArcVaultErrors.FeeExceedsMaximum();

        supportedToken = IERC20(supportedToken_);
        owner = owner_;
        guardian = guardian_;
        treasury = treasury_;
        platformFee = initialFee;
        nextChallengeId = 1; // id 0 is reserved as "no challenge"

        // No event for initial role assignment: constructor state is genesis and the
        // addresses are queryable. Transfers thereafter are always evented.
    }

    // ---------------------------------------------------------------------
    // Modifiers
    // ---------------------------------------------------------------------

    modifier onlyOwner() {
        if (msg.sender != owner) revert ArcVaultErrors.Unauthorized();
        _;
    }

    // ---------------------------------------------------------------------
    // Core lifecycle: create / deposit / withdraw
    // ---------------------------------------------------------------------

    /// @notice Create a new saving challenge and collect the first daily deposit plus
    ///         the platform fee atomically. The challenge is Active immediately and the
    ///         first check-in is credited (completedDays = 1, streaks = 1).
    /// @param dailyAmount  Exact USDC base units deposited per saving day.
    /// @param requiredDays Total deposit days required to complete (2–365).
    /// @param windowDays   Completion window in days (requiredDays–730).
    /// @param expectedFee  Slippage guard; must equal the current `platformFee`.
    /// @return challengeId The newly allocated challenge id.
    function createChallenge(
        uint256 dailyAmount,
        uint256 requiredDays,
        uint32 windowDays,
        uint256 expectedFee
    ) external nonReentrant returns (uint256 challengeId) {
        if (creationPaused || depositsPaused) {
            revert ArcVaultErrors.CreationPaused();
        }
        if (activeChallengeOf[msg.sender] != 0) revert ArcVaultErrors.ActiveChallengeExists();
        if (dailyAmount < MIN_DAILY_AMOUNT || dailyAmount > MAX_DAILY_AMOUNT) {
            revert ArcVaultErrors.InvalidDailyAmount();
        }
        if (requiredDays < MIN_REQUIRED_DAYS || requiredDays > MAX_REQUIRED_DAYS) {
            revert ArcVaultErrors.InvalidRequiredDays();
        }
        if (windowDays < requiredDays || windowDays > MAX_WINDOW_DAYS) {
            revert ArcVaultErrors.InvalidCompletionWindow();
        }
        // Slippage guard: the user reviewed `expectedFee`; if it changed, they must
        // re-review (spec §2.7, edge-case-matrix row "Fee changes between review and mining").
        if (expectedFee != platformFee) revert ArcVaultErrors.FeeMismatch();

        uint256 fee = platformFee;
        uint64 startDay = uint64(block.timestamp / DAY);
        // Exclusive deadline (spec §2.2). A deposit is valid while ts < deadline.
        uint64 deadline = (startDay + windowDays) * DAY;

        challengeId = nextChallengeId++;
        ArcVaultTypes.Challenge storage c = challenges[challengeId];
        c.owner = msg.sender;
        // forge-lint: disable-next-line(unsafe-typecast) safe: dailyAmount validated <= MAX_DAILY_AMOUNT (10^10 < 2^34)
        c.dailyAmount = uint96(dailyAmount);
        // forge-lint: disable-next-line(unsafe-typecast) safe: first principal == dailyAmount, same bound
        c.principal = uint128(dailyAmount);
        c.startDay = startDay;
        c.lastDepositDay = startDay;
        // forge-lint: disable-next-line(unsafe-typecast) safe: requiredDays validated in [MIN_REQUIRED_DAYS, MAX_REQUIRED_DAYS] = [2,365]
        c.requiredDays = uint32(requiredDays);
        c.completedDays = 1;
        c.currentStreak = 1;
        c.bestStreak = 1;
        c.createdAt = uint64(block.timestamp);
        c.deadline = deadline;
        c.status = ArcVaultTypes.ChallengeStatus.Active;

        // Accounting BEFORE the external transfer so a revert restores everything.
        totalUserPrincipal += dailyAmount;
        accruedFees += fee;

        userChallengeIds[msg.sender].push(challengeId);
        activeChallengeOf[msg.sender] = challengeId;

        // Interaction: pull exact first principal + fee. Delta-checked.
        _pullExact(msg.sender, dailyAmount + fee);

        emit ChallengeCreated(
            challengeId,
            msg.sender,
            dailyAmount,
            requiredDays,
            windowDays,
            startDay,
            deadline,
            // forge-lint: disable-next-line(unsafe-typecast) safe: dailyAmount validated <= MAX_DAILY_AMOUNT
            uint128(dailyAmount),
            fee
        );
        // Note: with MIN_REQUIRED_DAYS == 2 the challenge cannot complete at creation,
        // so ChallengeCompleted is intentionally not emitted here (spec §7).
    }

    /// @notice Deposit exactly the configured daily amount for the current saving day.
    ///         One credit per challenge per UTC day. The final required deposit
    ///         completes the challenge automatically.
    /// @param challengeId The caller's active challenge.
    function depositForToday(uint256 challengeId) external nonReentrant {
        ArcVaultTypes.Challenge storage c = challenges[challengeId];
        if (c.status == ArcVaultTypes.ChallengeStatus.None) {
            revert ArcVaultErrors.ChallengeNotFound();
        }
        if (c.owner != msg.sender) revert ArcVaultErrors.NotChallengeOwner();
        if (c.status != ArcVaultTypes.ChallengeStatus.Active) {
            // Distinguish Completed vs Closed for clearer reverts.
            if (c.status == ArcVaultTypes.ChallengeStatus.Completed) {
                revert ArcVaultErrors.ChallengeCompleted();
            }
            revert ArcVaultErrors.ChallengeClosed();
        }
        if (depositsPaused) revert ArcVaultErrors.DepositsPaused();

        uint64 day = uint64(block.timestamp / DAY);
        if (block.timestamp >= c.deadline) revert ArcVaultErrors.ChallengeExpired();
        if (day == c.lastDepositDay) revert ArcVaultErrors.AlreadyDepositedToday();

        uint96 amount = c.dailyAmount;

        // Effects.
        c.principal += amount; // safe: principal <= dailyAmount * 365 << 2^128
        c.completedDays += 1; // safe: bounded by requiredDays <= 365
        // Streak: consecutive day increments; any larger gap resets to 1 (spec §2.4).
        if (day == c.lastDepositDay + 1) {
            c.currentStreak += 1;
        } else {
            c.currentStreak = 1;
        }
        if (c.currentStreak > c.bestStreak) c.bestStreak = c.currentStreak;
        c.lastDepositDay = day;
        bool nowCompleted = c.completedDays == c.requiredDays;
        if (nowCompleted) c.status = ArcVaultTypes.ChallengeStatus.Completed;

        totalUserPrincipal += amount;

        // Interaction: pull exact daily amount. Delta-checked.
        _pullExact(msg.sender, amount);

        emit DailyDepositMade(
            challengeId,
            msg.sender,
            day,
            amount,
            c.principal,
            c.completedDays,
            c.currentStreak,
            c.bestStreak
        );
        if (nowCompleted) {
            emit ChallengeCompleted(
                challengeId, msg.sender, c.completedDays, uint64(block.timestamp)
            );
        }
    }

    /// @notice Withdraw 100% of recorded principal and close the challenge. Callable by
    ///         the challenge owner only, paid to that same owner, under every pause
    ///         combination. The recipient cannot be redirected. No fee, no penalty.
    /// @param challengeId The challenge to settle.
    function withdrawAll(uint256 challengeId) external nonReentrant {
        ArcVaultTypes.Challenge storage c = challenges[challengeId];
        if (c.status == ArcVaultTypes.ChallengeStatus.None) {
            revert ArcVaultErrors.ChallengeNotFound();
        }
        if (c.owner != msg.sender) revert ArcVaultErrors.NotChallengeOwner();

        ArcVaultTypes.ClosureReason reason;
        if (c.status == ArcVaultTypes.ChallengeStatus.Closed) {
            revert ArcVaultErrors.ChallengeClosed();
        } else if (c.status == ArcVaultTypes.ChallengeStatus.Completed) {
            reason = ArcVaultTypes.ClosureReason.CompletedWithdrawal;
        } else {
            // Active: EarlyExit before deadline, ExpiredWithdrawal at/after deadline.
            if (block.timestamp >= c.deadline) {
                reason = ArcVaultTypes.ClosureReason.ExpiredWithdrawal;
            } else {
                reason = ArcVaultTypes.ClosureReason.EarlyExit;
            }
        }

        uint128 amount = c.principal;
        if (amount == 0) revert ArcVaultErrors.NothingToWithdraw();

        // Effects (checks-effects-interactions). Principal zeroed and status terminal
        // BEFORE the external transfer; a failed transfer reverts the whole tx.
        c.principal = 0;
        c.currentStreak = 0; // spec §2.4: any withdrawal stores current streak as zero.
        c.status = ArcVaultTypes.ChallengeStatus.Closed;
        c.closureReason = reason;

        totalUserPrincipal -= amount;
        // Clearing the active pointer lets the owner create a new challenge. The
        // historical id remains queryable via userChallengeIds.
        activeChallengeOf[msg.sender] = 0;

        emit ChallengeClosed(challengeId, msg.sender, reason, amount, uint64(block.timestamp));

        // Interaction: push exact principal to the fixed recipient (the owner).
        _pushExact(msg.sender, amount);

        emit PrincipalWithdrawn(challengeId, msg.sender, amount);
    }

    // ---------------------------------------------------------------------
    // Fee governance (owner)
    // ---------------------------------------------------------------------

    /// @notice Set a new platform creation fee within the immutable hard cap. Does not
    ///         affect any existing challenge's accounting (spec §2.7).
    function setPlatformFee(uint256 newFee) external onlyOwner {
        if (newFee > MAX_FEE) revert ArcVaultErrors.FeeExceedsMaximum();
        uint256 oldFee = platformFee;
        platformFee = newFee;
        emit PlatformFeeUpdated(msg.sender, oldFee, newFee);
    }

    // ---------------------------------------------------------------------
    // Pause governance (owner or guardian can pause; only owner can unpause)
    // ---------------------------------------------------------------------

    /// @notice Pause new challenge creation. Callable by owner or guardian.
    function pauseCreation() external {
        if (msg.sender != owner && msg.sender != guardian) revert ArcVaultErrors.Unauthorized();
        if (creationPaused) revert ArcVaultErrors.AlreadyPaused();
        creationPaused = true;
        emit CreationPauseChanged(msg.sender, true);
    }

    /// @notice Pause daily deposits. Callable by owner or guardian.
    function pauseDeposits() external {
        if (msg.sender != owner && msg.sender != guardian) revert ArcVaultErrors.Unauthorized();
        if (depositsPaused) revert ArcVaultErrors.AlreadyPaused();
        depositsPaused = true;
        emit DepositPauseChanged(msg.sender, true);
    }

    /// @notice Unpause challenge creation. Owner only (spec §4: guardian cannot unpause).
    function unpauseCreation() external onlyOwner {
        if (!creationPaused) revert ArcVaultErrors.NotPaused();
        creationPaused = false;
        emit CreationPauseChanged(msg.sender, false);
    }

    /// @notice Unpause daily deposits. Owner only.
    function unpauseDeposits() external onlyOwner {
        if (!depositsPaused) revert ArcVaultErrors.NotPaused();
        depositsPaused = false;
        emit DepositPauseChanged(msg.sender, false);
    }

    // ---------------------------------------------------------------------
    // Two-step role transfers
    // ---------------------------------------------------------------------

    /// @notice Nominate a new contract owner. The nominee gains nothing until
    ///         `acceptOwnership` is called. Re-nominating overwrites a pending nominee.
    function beginOwnershipTransfer(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert ArcVaultErrors.ZeroAddress();
        pendingOwner = newOwner;
        emit OwnershipTransferStarted(owner, newOwner);
    }

    /// @notice Accept contract ownership. Caller must be the pending owner.
    function acceptOwnership() external {
        if (msg.sender != pendingOwner) revert ArcVaultErrors.Unauthorized();
        address previous = owner;
        owner = msg.sender;
        pendingOwner = address(0);
        emit OwnershipTransferred(previous, msg.sender);
    }

    /// @notice Nominate a new treasury. Current treasury must accept.
    function beginTreasuryTransfer(address newTreasury) external onlyOwner {
        if (newTreasury == address(0)) revert ArcVaultErrors.ZeroAddress();
        pendingTreasury = newTreasury;
        emit TreasuryTransferStarted(treasury, newTreasury);
    }

    /// @notice Accept the treasury role. Caller must be the pending treasury.
    function acceptTreasury() external {
        if (msg.sender != pendingTreasury) revert ArcVaultErrors.UnauthorizedTreasury();
        address previous = treasury;
        treasury = msg.sender;
        pendingTreasury = address(0);
        emit TreasuryTransferred(previous, msg.sender);
    }

    /// @notice Nominate a new guardian. Nominee must accept.
    function beginGuardianTransfer(address newGuardian) external onlyOwner {
        if (newGuardian == address(0)) revert ArcVaultErrors.ZeroAddress();
        pendingGuardian = newGuardian;
        emit GuardianTransferStarted(guardian, newGuardian);
    }

    /// @notice Accept the guardian role. Caller must be the pending guardian.
    function acceptGuardian() external {
        if (msg.sender != pendingGuardian) revert ArcVaultErrors.UnauthorizedGuardian();
        address previous = guardian;
        guardian = msg.sender;
        pendingGuardian = address(0);
        emit GuardianTransferred(previous, msg.sender);
    }

    // ---------------------------------------------------------------------
    // Treasury fee withdrawal
    // ---------------------------------------------------------------------

    /// @notice Withdraw accrued platform fees to the treasury. Never touches principal.
    /// @param amount USDC base units to withdraw; must be 0 < amount <= accruedFees.
    function withdrawPlatformFees(uint256 amount) external nonReentrant {
        if (msg.sender != treasury) revert ArcVaultErrors.UnauthorizedTreasury();
        if (amount == 0) revert ArcVaultErrors.ZeroAmount();
        if (amount > accruedFees) revert ArcVaultErrors.InsufficientAccruedFees();

        accruedFees -= amount; // reduce liability BEFORE transfer (CEI).

        _pushExact(treasury, amount);

        emit FeesWithdrawn(treasury, amount, accruedFees);
    }

    // ---------------------------------------------------------------------
    // Asset recovery (owner only, bounded away from liabilities)
    // ---------------------------------------------------------------------

    /// @notice Recover an unsupported ERC-20 token to treasury. The official USDC token
    ///         is explicitly rejected here; use `recoverSurplusUSDC` for surplus USDC.
    function recoverUnsupportedToken(address token, uint256 amount)
        external
        nonReentrant
        onlyOwner
    {
        if (amount == 0) revert ArcVaultErrors.ZeroAmount();
        if (token == address(supportedToken)) revert ArcVaultErrors.CannotRecoverSupportedToken();
        uint256 bal = IERC20(token).balanceOf(address(this));
        if (amount > bal) revert ArcVaultErrors.InsufficientBalance();

        IERC20(token).safeTransfer(treasury, amount);
        emit AssetRecovered(token, treasury, amount, ArcVaultTypes.AssetClass.UnsupportedToken);
    }

    /// @notice Recover provable surplus USDC to treasury. Surplus is the token balance
    ///         in excess of both liabilities; this can never reduce either liability.
    function recoverSurplusUSDC(uint256 amount) external nonReentrant onlyOwner {
        if (amount == 0) revert ArcVaultErrors.ZeroAmount();
        uint256 balance = supportedToken.balanceOf(address(this));
        uint256 surplus = balance - totalUserPrincipal - accruedFees;
        if (amount > surplus) revert ArcVaultErrors.InsufficientSurplus();

        supportedToken.safeTransfer(treasury, amount);
        emit AssetRecovered(
            address(supportedToken), treasury, amount, ArcVaultTypes.AssetClass.SurplusUSDC
        );
    }

    /// @notice Recover forced native token (arrives via selfdestruct etc., since
    ///         receive/fallback revert normal sends) to treasury. No USDC state effect.
    function recoverForcedNative(uint256 amount) external nonReentrant onlyOwner {
        if (amount == 0) revert ArcVaultErrors.ZeroAmount();
        if (amount > address(this).balance) revert ArcVaultErrors.InsufficientBalance();

        (bool ok,) = treasury.call{ value: amount }("");
        if (!ok) revert ArcVaultErrors.NativeTransferFailed();

        emit AssetRecovered(address(0), treasury, amount, ArcVaultTypes.AssetClass.Native);
    }

    // ---------------------------------------------------------------------
    // Views
    // ---------------------------------------------------------------------

    /// @notice Full challenge record by id.
    function getChallenge(uint256 challengeId)
        external
        view
        returns (ArcVaultTypes.Challenge memory)
    {
        return challenges[challengeId];
    }

    /// @notice Effective status including the derived `Expired` view of an Active
    ///         challenge past its deadline (spec §3, §2.5).
    function effectiveStatus(uint256 challengeId)
        external
        view
        returns (ArcVaultTypes.EffectiveStatus)
    {
        ArcVaultTypes.Challenge storage c = challenges[challengeId];
        if (c.status == ArcVaultTypes.ChallengeStatus.None) {
            return ArcVaultTypes.EffectiveStatus.None;
        }
        if (c.status == ArcVaultTypes.ChallengeStatus.Closed) {
            return ArcVaultTypes.EffectiveStatus.Closed;
        }
        if (c.status == ArcVaultTypes.ChallengeStatus.Completed) {
            return ArcVaultTypes.EffectiveStatus.Completed;
        }
        // Active: derive expiry from timestamp.
        if (block.timestamp >= c.deadline) return ArcVaultTypes.EffectiveStatus.Expired;
        return ArcVaultTypes.EffectiveStatus.Active;
    }

    /// @notice Effective current streak. For an Active challenge, a missed day
    ///         (`currentDay > lastDepositDay + 1`) yields zero without an eager write
    ///         (spec §2.4). Completed preserves the achieved streak; Closed stores zero.
    function effectiveCurrentStreak(uint256 challengeId) external view returns (uint32) {
        ArcVaultTypes.Challenge storage c = challenges[challengeId];
        if (c.status == ArcVaultTypes.ChallengeStatus.Active) {
            if (uint64(block.timestamp / DAY) > c.lastDepositDay + 1) return 0;
        }
        return c.currentStreak;
    }

    /// @notice Current UTC saving day index = floor(block.timestamp / 1 day).
    function currentDay() external view returns (uint64) {
        return uint64(block.timestamp / DAY);
    }

    /// @notice Paginated challenge-id history for a wallet. `cursor` is a start index
    ///         (0 for the first page); returns a page of ids and the next cursor
    ///         (0 when exhausted). Page size is capped at MAX_PAGE_SIZE.
    function getUserChallengeIds(address user, uint256 cursor, uint256 limit)
        external
        view
        returns (uint256[] memory ids, uint256 nextCursor)
    {
        uint256[] storage all = userChallengeIds[user];
        uint256 total = all.length;
        if (limit > MAX_PAGE_SIZE) limit = MAX_PAGE_SIZE; // cap first
        if (cursor > total) cursor = total;
        uint256 end = cursor + limit;
        if (end > total) end = total;
        uint256 count = end - cursor;
        ids = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            ids[i] = all[cursor + i];
        }
        nextCursor = end == total ? 0 : end;
    }

    /// @notice Total number of challenges ever created by a wallet (history length).
    function userChallengeCount(address user) external view returns (uint256) {
        return userChallengeIds[user].length;
    }

    /// @notice Solvency-relevant accounting snapshot:
    ///         (token balance, total user principal liability, accrued fees liability).
    function contractAccounting()
        external
        view
        returns (uint256 tokenBalance, uint256 totalUserPrincipalValue, uint256 accruedFeesValue)
    {
        return (supportedToken.balanceOf(address(this)), totalUserPrincipal, accruedFees);
    }

    // ---------------------------------------------------------------------
    // Internal token helpers — balance-delta-checked (spec §2.7, §2.8)
    // ---------------------------------------------------------------------

    /// @dev Pull `amount` from `from` and assert the contract balance grew by exactly
    ///      `amount`. Reverts on fee-on-transfer or any nonconforming behavior.
    function _pullExact(address from, uint256 amount) private {
        uint256 balBefore = supportedToken.balanceOf(address(this));
        supportedToken.safeTransferFrom(from, address(this), amount);
        if (supportedToken.balanceOf(address(this)) - balBefore != amount) {
            revert ArcVaultErrors.TransferDeltaMismatch();
        }
    }

    /// @dev Push `amount` to `to` and assert the contract balance fell by exactly
    ///      `amount`. `balBefore >= amount` is guaranteed by solc 0.8 checked math and
    ///      the fact we only push liabilities we hold.
    function _pushExact(address to, uint256 amount) private {
        uint256 balBefore = supportedToken.balanceOf(address(this));
        supportedToken.safeTransfer(to, amount);
        if (balBefore - supportedToken.balanceOf(address(this)) != amount) {
            revert ArcVaultErrors.TransferDeltaMismatch();
        }
    }

    // ---------------------------------------------------------------------
    // Native-token handling — normal sends are rejected (spec §2.8)
    // ---------------------------------------------------------------------

    receive() external payable {
        revert ArcVaultErrors.NativeTokenNotAccepted();
    }

    fallback() external payable {
        revert ArcVaultErrors.NativeTokenNotAccepted();
    }
}
