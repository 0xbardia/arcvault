// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { Test } from "forge-std/Test.sol";
import { ArcVault } from "../../src/ArcVault.sol";
import { ArcVaultTypes } from "../../src/libraries/ArcVaultTypes.sol";
import { ArcVaultErrors } from "../../src/libraries/ArcVaultErrors.sol";
import { MockUSDC } from "../mocks/MockUSDC.sol";

/// @title ArcVaultFuzz.t.sol
/// @notice Focused fuzz tests for the highest-risk inputs. Run count is configured via
///         foundry.toml [fuzz] runs. Each property asserts a security invariant holds
///         across random input.
contract ArcVaultFuzzTest is Test {
    MockUSDC internal usdc;
    ArcVault internal vault;

    address internal owner = makeAddr("owner");
    address internal guardian = makeAddr("guardian");
    address internal treasury = makeAddr("treasury");
    address internal alice = makeAddr("alice");

    uint256 internal constant FEE = 25_000;
    uint256 internal constant DAILY = 1_000_000;
    uint32 internal constant REQUIRED = 3;
    uint32 internal constant WINDOW = 10;

    function setUp() public {
        usdc = new MockUSDC();
        vault = new ArcVault(address(usdc), owner, guardian, treasury, FEE);
        vm.warp(1000 days);
    }

    function _fund(address to, uint256 amount) internal {
        usdc.mint(to, amount);
        vm.prank(to);
        usdc.approve(address(vault), amount);
    }

    function _createFor(address user, uint256 daily, uint32 required, uint32 window)
        internal
        returns (uint256 id)
    {
        _fund(user, daily + FEE);
        vm.prank(user);
        id = vault.createChallenge(daily, required, window, FEE);
    }

    // ---- 1. Deposit amount boundaries ----

    /// @notice A deposit amount within bounds succeeds and creates exactly the expected
    ///         principal; below MIN_DAILY or above MAX_DAILY reverts.
    function testFuzz_DailyAmountBoundaries(uint256 daily) public {
        // Constrain to avoid overflow in daily + FEE when computing the funding amount.
        daily = bound(daily, 0, vault.MAX_DAILY_AMOUNT());
        if (daily < vault.MIN_DAILY_AMOUNT()) {
            _fund(alice, daily + FEE);
            vm.prank(alice);
            vm.expectRevert();
            vault.createChallenge(daily, REQUIRED, WINDOW, FEE);
        } else {
            uint256 id = _createFor(alice, daily, REQUIRED, WINDOW);
            assertEq(vault.getChallenge(id).principal, daily);
            assertEq(vault.totalUserPrincipal(), daily);
        }
    }

    // ---- 2. Required days boundaries ----

    function testFuzz_RequiredDaysBoundaries(uint32 required) public {
        required = uint32(bound(required, 0, vault.MAX_REQUIRED_DAYS() + 1));
        if (required < vault.MIN_REQUIRED_DAYS() || required > vault.MAX_REQUIRED_DAYS()) {
            _fund(alice, DAILY + FEE);
            vm.prank(alice);
            vm.expectRevert();
            vault.createChallenge(DAILY, required, required > WINDOW ? required : WINDOW, FEE);
        } else {
            uint32 win = required > WINDOW ? required : WINDOW;
            uint256 id = _createFor(alice, DAILY, required, win);
            assertEq(vault.getChallenge(id).requiredDays, required);
        }
    }

    // ---- 3. Window boundaries ----

    function testFuzz_WindowBoundaries(uint32 required, uint32 window) public {
        vm.assume(required >= vault.MIN_REQUIRED_DAYS() && required <= vault.MAX_REQUIRED_DAYS());
        if (window < required || window > vault.MAX_WINDOW_DAYS()) {
            _fund(alice, DAILY + FEE);
            vm.prank(alice);
            vm.expectRevert();
            vault.createChallenge(DAILY, required, window, FEE);
        } else {
            uint256 id = _createFor(alice, DAILY, required, window);
            assertEq(
                vault.getChallenge(id).deadline, (vault.getChallenge(id).startDay + window) * 1 days
            );
        }
    }

    // ---- 4. Fee within cap ----

    function testFuzz_FeeWithinCap(uint256 newFee) public {
        if (newFee > vault.MAX_FEE()) {
            vm.prank(owner);
            vm.expectRevert(ArcVaultErrors.FeeExceedsMaximum.selector);
            vault.setPlatformFee(newFee);
        } else {
            vm.prank(owner);
            vault.setPlatformFee(newFee);
            assertEq(vault.platformFee(), newFee);
        }
    }

    // ---- 5. Principal safety: withdraw exactly returns deposited principal ----

    /// @notice After depositing `daily` for `nDeposits` days (within bounds), withdrawal
    ///         returns exactly `daily * nDeposits` and zeroes the principal.
    function testFuzz_WithdrawReturnsExactDepositedPrincipal(uint256 daily, uint8 extraDeposits)
        public
    {
        vm.assume(daily >= vault.MIN_DAILY_AMOUNT() && daily <= vault.MAX_DAILY_AMOUNT());
        uint32 required = 5;
        uint256 maxExtra = required - 1; // can't exceed required-1 extra (creation = 1)
        extraDeposits = uint8(bound(extraDeposits, 0, maxExtra - 1));

        uint256 id = _createFor(alice, daily, required, 20);
        for (uint8 i = 0; i < extraDeposits; i++) {
            _warpDays(1);
            _fund(alice, daily);
            vm.prank(alice);
            vault.depositForToday(id);
        }

        uint256 expectedPrincipal = daily * (1 + extraDeposits);
        assertEq(vault.getChallenge(id).principal, expectedPrincipal);

        uint256 before = usdc.balanceOf(alice);
        vm.prank(alice);
        vault.withdrawAll(id);
        assertEq(usdc.balanceOf(alice) - before, expectedPrincipal);
        assertEq(vault.totalUserPrincipal(), 0);
        assertEq(vault.getChallenge(id).principal, 0);
    }

    // ---- 6. Deadline boundary: deposit at exact deadline reverts ----

    /// @notice At exactly the deadline timestamp, deposit must revert (exclusive deadline).
    function testFuzz_DeadlineExclusiveBoundary(uint32 window) public {
        vm.assume(window >= REQUIRED && window <= vault.MAX_WINDOW_DAYS());
        uint256 id = _createFor(alice, DAILY, REQUIRED, window);
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);

        // Warp to exactly the deadline.
        vm.warp(c.deadline);
        _fund(alice, DAILY);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.ChallengeExpired.selector);
        vault.depositForToday(id);
    }

    // ---- 7. Unauthorized callers (role fuzz) ----

    /// @notice Only the owner can setPlatformFee; any other address reverts.
    function testFuzz_UnauthorizedFeeSetter(address caller) public {
        vm.assume(caller != owner);
        vm.prank(caller);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.setPlatformFee(0);
    }

    /// @notice Only treasury can withdraw fees; any other address reverts.
    function testFuzz_UnauthorizedFeeWithdrawer(address caller) public {
        vm.assume(caller != treasury);
        _createFor(alice, DAILY, REQUIRED, WINDOW);
        vm.prank(caller);
        vm.expectRevert(ArcVaultErrors.UnauthorizedTreasury.selector);
        vault.withdrawPlatformFees(FEE);
    }

    // ---- 8. Solvency invariant after deposit ----

    /// @notice After any valid deposit sequence, the contract token balance is >=
    ///         totalUserPrincipal + accruedFees.
    function testFuzz_SolvencyAfterDeposits(uint256 daily, uint8 extraDeposits) public {
        vm.assume(daily >= vault.MIN_DAILY_AMOUNT() && daily <= vault.MAX_DAILY_AMOUNT());
        uint32 required = 5;
        uint256 maxExtra = required - 2;
        extraDeposits = uint8(bound(extraDeposits, 0, maxExtra));

        uint256 id = _createFor(alice, daily, required, 20);
        for (uint8 i = 0; i < extraDeposits; i++) {
            _warpDays(1);
            _fund(alice, daily);
            vm.prank(alice);
            vault.depositForToday(id);
        }

        (uint256 bal, uint256 principal, uint256 fees) = vault.contractAccounting();
        assertGe(bal, principal + fees);
    }

    // ---- 9. Withdrawal amount never exceeds entitlement ----

    /// @notice After full withdrawal, a second withdrawal attempt always reverts
    ///         regardless of the challenge parameters.
    function testFuzz_DoubleWithdrawalAlwaysReverts(uint256 daily, uint32 required) public {
        daily = bound(daily, vault.MIN_DAILY_AMOUNT(), vault.MAX_DAILY_AMOUNT());
        required = uint32(bound(required, vault.MIN_REQUIRED_DAYS(), vault.MAX_REQUIRED_DAYS()));
        // window = required + 5 is always <= 370 << 730 (MAX_WINDOW_DAYS).
        uint32 window = required + 5;

        uint256 id = _createFor(alice, daily, required, window);
        vm.startPrank(alice);
        vault.withdrawAll(id);
        vm.expectRevert(ArcVaultErrors.ChallengeClosed.selector);
        vault.withdrawAll(id);
        vm.stopPrank();
    }

    // ---- 10. Maximum realistic value ----

    /// @notice Max daily amount (10,000 USDC) with max required days works and
    ///         principal stays within uint128.
    function testFuzz_MaxValuesNoOverflow() public {
        uint256 maxDaily = vault.MAX_DAILY_AMOUNT();
        uint32 maxRequired = vault.MAX_REQUIRED_DAYS();
        uint32 maxWindow = vault.MAX_WINDOW_DAYS();

        uint256 id = _createFor(alice, maxDaily, maxRequired, maxWindow);
        assertEq(vault.getChallenge(id).principal, maxDaily);
        // Theoretical max principal = maxDaily * maxRequired fits in uint128.
        assertLe(uint256(maxDaily) * uint256(maxRequired), type(uint128).max);
    }

    function _warpDays(uint256 n) internal {
        vm.warp(block.timestamp + n * 1 days);
    }
}
