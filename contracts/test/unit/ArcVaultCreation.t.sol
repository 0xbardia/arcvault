// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ArcVaultTestBase } from "../ArcVaultTestBase.sol";
import { ArcVault } from "../../src/ArcVault.sol";
import { ArcVaultTypes } from "../../src/libraries/ArcVaultTypes.sol";
import { ArcVaultErrors } from "../../src/libraries/ArcVaultErrors.sol";

/// @title ArcVaultCreation.t.sol
/// @notice Challenge-creation behavior: valid creation, atomic first deposit, accounting,
///         and every input-validation revert.
contract ArcVaultCreationTest is ArcVaultTestBase {
    function testCreateSucceedsAndRecordsAllFields() public {
        uint256 id = _createFor(alice);

        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.owner, alice);
        assertEq(c.dailyAmount, DEFAULT_DAILY);
        assertEq(c.principal, DEFAULT_DAILY);
        assertEq(c.requiredDays, DEFAULT_REQUIRED);
        assertEq(c.completedDays, 1);
        assertEq(c.currentStreak, 1);
        assertEq(c.bestStreak, 1);
        assertEq(uint256(c.status), uint256(ArcVaultTypes.ChallengeStatus.Active));
        assertEq(uint256(c.closureReason), uint256(ArcVaultTypes.ClosureReason.None));
        assertEq(c.startDay, DAY0 / 1 days);
        assertEq(c.lastDepositDay, DAY0 / 1 days);
        assertEq(c.deadline, (c.startDay + DEFAULT_WINDOW) * 1 days);
        assertEq(c.createdAt, DAY0);
    }

    function testCreateFirstDepositAtomic_PrincipalAndFeeRecordedSeparately() public {
        uint256 beforeBalanceAlice = usdc.balanceOf(alice);
        _fund(alice, DEFAULT_DAILY + DEFAULT_FEE);
        uint256 fundedBalance = usdc.balanceOf(alice);

        vm.prank(alice);
        uint256 id =
            vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);

        // Alice spent exactly dailyAmount + fee.
        assertEq(fundedBalance - usdc.balanceOf(alice), DEFAULT_DAILY + DEFAULT_FEE);
        assertEq(usdc.balanceOf(address(vault)), DEFAULT_DAILY + DEFAULT_FEE);

        // Accounting separated.
        assertEq(vault.totalUserPrincipal(), DEFAULT_DAILY);
        assertEq(vault.accruedFees(), DEFAULT_FEE);

        // Id allocation monotonic from 1.
        assertEq(id, 1);
        assertEq(vault.nextChallengeId(), 2);
        assertEq(vault.activeChallengeOf(alice), id);
    }

    function testCreateEmitsChallengeCreated() public {
        _fund(alice, DEFAULT_DAILY + DEFAULT_FEE);
        vm.prank(alice);
        vm.expectEmit(true, true, false, true);
        emit ArcVault.ChallengeCreated(
            1,
            alice,
            DEFAULT_DAILY,
            DEFAULT_REQUIRED,
            DEFAULT_WINDOW,
            DAY0 / 1 days,
            (DAY0 / 1 days + DEFAULT_WINDOW) * 1 days,
            uint128(DEFAULT_DAILY),
            DEFAULT_FEE
        );
        vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    // ---- input validation -----------------------------------------------------

    function testRevertZeroDailyAmount() public {
        _fund(alice, DEFAULT_FEE);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.InvalidDailyAmount.selector);
        vault.createChallenge(0, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    function testRevertBelowMinDailyAmount() public {
        _fund(alice, DEFAULT_FEE + 9_999);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.InvalidDailyAmount.selector);
        vault.createChallenge(9_999, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    function testMinBoundaryDailyAmountSucceeds() public {
        uint256 min = vault.MIN_DAILY_AMOUNT();
        _fund(alice, min + DEFAULT_FEE);
        vm.prank(alice);
        vault.createChallenge(min, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    function testRevertAboveMaxDailyAmount() public {
        uint256 max = vault.MAX_DAILY_AMOUNT();
        _fund(alice, max + DEFAULT_FEE + 1);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.InvalidDailyAmount.selector);
        vault.createChallenge(max + 1, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    function testMaxBoundaryDailyAmountSucceeds() public {
        uint256 max = vault.MAX_DAILY_AMOUNT();
        _fund(alice, max + DEFAULT_FEE);
        vm.prank(alice);
        vault.createChallenge(max, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    function testRevertRequiredDaysZero() public {
        _fund(alice, DEFAULT_DAILY + DEFAULT_FEE);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.InvalidRequiredDays.selector);
        vault.createChallenge(DEFAULT_DAILY, 0, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    function testRevertRequiredDaysOne() public {
        _fund(alice, DEFAULT_DAILY + DEFAULT_FEE);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.InvalidRequiredDays.selector);
        vault.createChallenge(DEFAULT_DAILY, 1, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    function testRevertRequiredDaysAbove365() public {
        _fund(alice, DEFAULT_DAILY + DEFAULT_FEE);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.InvalidRequiredDays.selector);
        vault.createChallenge(DEFAULT_DAILY, 366, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    function testRevertWindowBelowRequiredDays() public {
        _fund(alice, DEFAULT_DAILY + DEFAULT_FEE);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.InvalidCompletionWindow.selector);
        vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_REQUIRED - 1, DEFAULT_FEE);
    }

    function testRevertWindowAbove730() public {
        _fund(alice, DEFAULT_DAILY + DEFAULT_FEE);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.InvalidCompletionWindow.selector);
        vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, 731, DEFAULT_FEE);
    }

    function testWindowBoundaryEqualRequiredAndMaxSucceed() public {
        // window == requiredDays is allowed (no gap).
        _fund(alice, DEFAULT_DAILY + DEFAULT_FEE);
        vm.prank(alice);
        vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_REQUIRED, DEFAULT_FEE);
    }

    function testRevertSecondActiveChallenge() public {
        _createFor(alice);
        _fund(alice, DEFAULT_DAILY + DEFAULT_FEE);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.ActiveChallengeExists.selector);
        vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    function testRevertFeeMismatch_SlippageGuard() public {
        _fund(alice, DEFAULT_DAILY + DEFAULT_FEE);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.FeeMismatch.selector);
        vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE + 1);
    }

    function testRevertInsufficientAllowance() public {
        usdc.mint(alice, DEFAULT_DAILY + DEFAULT_FEE);
        // deliberately do NOT approve
        vm.prank(alice);
        vm.expectRevert();
        vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    function testRevertInsufficientBalance() public {
        // approve full but mint less
        usdc.mint(alice, DEFAULT_DAILY); // missing the fee
        vm.startPrank(alice);
        usdc.approve(address(vault), DEFAULT_DAILY + DEFAULT_FEE);
        vm.expectRevert();
        vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
        vm.stopPrank();
    }

    function testRevertTransferFailureLeavesNoState() public {
        // Fund only the principal but approve principal+fee: transferFrom will fail.
        usdc.mint(alice, DEFAULT_DAILY);
        vm.startPrank(alice);
        usdc.approve(address(vault), DEFAULT_DAILY + DEFAULT_FEE);
        vm.expectRevert();
        vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
        vm.stopPrank();

        // No challenge allocated, no accounting.
        assertEq(vault.nextChallengeId(), 1);
        assertEq(vault.totalUserPrincipal(), 0);
        assertEq(vault.accruedFees(), 0);
        assertEq(vault.activeChallengeOf(alice), 0);
        assertEq(usdc.balanceOf(address(vault)), 0);
    }

    function testRevertCreationWhileCreationPaused() public {
        vm.prank(guardian);
        vault.pauseCreation();
        _fund(alice, DEFAULT_DAILY + DEFAULT_FEE);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.CreationPaused.selector);
        vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    function testRevertCreationWhileDepositsPaused() public {
        // Deposits pause also blocks creation (creation includes a first deposit).
        vm.prank(guardian);
        vault.pauseDeposits();
        _fund(alice, DEFAULT_DAILY + DEFAULT_FEE);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.CreationPaused.selector);
        vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
    }
}
