// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ArcVaultTestBase } from "../ArcVaultTestBase.sol";
import { ArcVault } from "../../src/ArcVault.sol";
import { ArcVaultTypes } from "../../src/libraries/ArcVaultTypes.sol";
import { ArcVaultErrors } from "../../src/libraries/ArcVaultErrors.sol";

/// @title ArcVaultStateMachine.t.sol
/// @notice Focused tests on lifecycle transition integrity: every valid and invalid
///         state transition, terminal-state resurrection prevention, and same-block
///         ordering. Complements the existing TimeBoundaries suite with state-machine
///         completeness and cross-user isolation.
contract ArcVaultStateMachineTest is ArcVaultTestBase {
    // ---- A. Valid transitions ----

    /// @notice Active -> Completed (final deposit) -> Closed (withdrawal).
    function testActiveToCompletedToClosed() public {
        uint256 id = _createFor(alice, DEFAULT_DAILY, 2, 5);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY);

        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(uint256(c.status), uint256(ArcVaultTypes.ChallengeStatus.Completed));

        vm.prank(alice);
        vault.withdrawAll(id);
        c = vault.getChallenge(id);
        assertEq(uint256(c.status), uint256(ArcVaultTypes.ChallengeStatus.Closed));
    }

    /// @notice Active -> Closed (early exit before deadline).
    function testActiveToClosedEarlyExit() public {
        uint256 id = _createFor(alice);
        vm.prank(alice);
        vault.withdrawAll(id);
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(uint256(c.status), uint256(ArcVaultTypes.ChallengeStatus.Closed));
        assertEq(uint256(c.closureReason), uint256(ArcVaultTypes.ClosureReason.EarlyExit));
    }

    /// @notice Active -> Closed (expired withdrawal at/after deadline).
    function testActiveToClosedExpired() public {
        uint256 id = _createFor(alice, DEFAULT_DAILY, 3, 3);
        // Warp past the deadline: deadline = (1000 + 3) days.
        vm.warp((DAY0 / 1 days + 3) * 1 days + 1);
        vm.prank(alice);
        vault.withdrawAll(id);
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(uint256(c.status), uint256(ArcVaultTypes.ChallengeStatus.Closed));
        assertEq(uint256(c.closureReason), uint256(ArcVaultTypes.ClosureReason.ExpiredWithdrawal));
    }

    // ---- B. Terminal-state resurrection prevention ----

    /// @notice A Completed challenge cannot receive deposits.
    function testRevertDepositOnCompleted() public {
        uint256 id = _createFor(alice, DEFAULT_DAILY, 2, 5);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY); // completes
        _warpDays(1);
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.ChallengeCompleted.selector);
        vault.depositForToday(id);
    }

    /// @notice A Completed challenge cannot be completed twice (no duplicate rights).
    function testRevertWithdrawOnCompletedTwice() public {
        uint256 id = _createFor(alice, DEFAULT_DAILY, 2, 5);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY);

        vm.startPrank(alice);
        vault.withdrawAll(id);
        vm.expectRevert(ArcVaultErrors.ChallengeClosed.selector);
        vault.withdrawAll(id);
        vm.stopPrank();
    }

    /// @notice Expired-derived state is not stored: withdrawing after expiry works
    ///         and after that the challenge is terminal Closed.
    function testExpiryIsDerivedNotStored() public {
        uint256 id = _createFor(alice, DEFAULT_DAILY, 3, 3);
        vm.warp((DAY0 / 1 days + 3) * 1 days + 1);
        // effectiveStatus shows Expired, but stored status is Active.
        assertEq(uint256(vault.effectiveStatus(id)), uint256(ArcVaultTypes.EffectiveStatus.Expired));
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(uint256(c.status), uint256(ArcVaultTypes.ChallengeStatus.Active));

        // Withdrawal works (principal not stranded).
        vm.prank(alice);
        vault.withdrawAll(id);
        c = vault.getChallenge(id);
        assertEq(uint256(c.status), uint256(ArcVaultTypes.ChallengeStatus.Closed));
    }

    // ---- C. Deposit in invalid state ----

    function testRevertDepositOnUnknownChallenge() public {
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.ChallengeNotFound.selector);
        vault.depositForToday(999);
    }

    function testRevertDepositOnClosed() public {
        uint256 id = _createFor(alice);
        vm.prank(alice);
        vault.withdrawAll(id);
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.ChallengeClosed.selector);
        vault.depositForToday(id);
    }

    // ---- D. Completion at exact boundary ----

    /// @notice Final deposit that completes the challenge lands exactly at requiredDays.
    function testCompletionAtExactBoundary() public {
        uint256 id = _createFor(alice, DEFAULT_DAILY, 3, 5);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY);
        assertEq(uint256(vault.effectiveStatus(id)), uint256(ArcVaultTypes.EffectiveStatus.Active));
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY);
        // Now completedDays == requiredDays (3) -> Completed.
        assertEq(
            uint256(vault.effectiveStatus(id)), uint256(ArcVaultTypes.EffectiveStatus.Completed)
        );
    }

    // ---- E. Same-block action ordering ----

    /// @notice Create + deposit + withdraw cannot happen in the same block because
    ///         deposit requires day > lastDepositDay, and lastDepositDay == startDay
    ///         at creation. Same-block deposit reverts.
    function testSameBlockCreateDepositReverts() public {
        uint256 id = _createFor(alice);
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.AlreadyDepositedToday.selector);
        vault.depositForToday(id);
    }

    /// @notice Create + withdraw in the same block is allowed (early exit immediately).
    function testSameBlockCreateWithdrawAllowed() public {
        usdc.mint(alice, DEFAULT_DAILY + DEFAULT_FEE);
        vm.startPrank(alice);
        usdc.approve(address(vault), DEFAULT_DAILY + DEFAULT_FEE);
        uint256 id =
            vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
        vault.withdrawAll(id);
        vm.stopPrank();
        assertEq(usdc.balanceOf(alice), DEFAULT_DAILY);
        assertEq(vault.activeChallengeOf(alice), 0);
    }

    // ---- F. Cross-user isolation ----

    /// @notice Bob cannot deposit into alice's challenge.
    function testRevertNonOwnerDepositCrossUser() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        _fund(bob, DEFAULT_DAILY);
        vm.prank(bob);
        vm.expectRevert(ArcVaultErrors.NotChallengeOwner.selector);
        vault.depositForToday(id);
    }

    /// @notice Bob cannot withdraw alice's principal.
    function testRevertCrossUserWithdrawal() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY);
        vm.prank(bob);
        vm.expectRevert(ArcVaultErrors.NotChallengeOwner.selector);
        vault.withdrawAll(id);
        // Alice's principal untouched.
        assertEq(vault.totalUserPrincipal(), DEFAULT_DAILY * 2);
    }

    /// @notice One user's withdrawal does not affect another's entitlement.
    function testMultipleUsersAccountingIsolated() public {
        uint256 idA = _createFor(alice);
        uint256 idB = _createFor(bob);

        // Alice deposits and withdraws early.
        _warpDays(1);
        _depositAs(alice, idA, DEFAULT_DAILY);
        uint256 aliceBefore = usdc.balanceOf(alice);
        vm.prank(alice);
        vault.withdrawAll(idA);
        assertEq(usdc.balanceOf(alice) - aliceBefore, DEFAULT_DAILY * 2);

        // Bob's challenge and principal are unaffected.
        ArcVaultTypes.Challenge memory cB = vault.getChallenge(idB);
        assertEq(cB.principal, DEFAULT_DAILY);
        assertEq(uint256(cB.status), uint256(ArcVaultTypes.ChallengeStatus.Active));
        assertEq(vault.totalUserPrincipal(), DEFAULT_DAILY); // only bob's remains
    }

    /// @notice Bob's direct transfer to the vault does not credit alice or affect
    ///         her accounting.
    function testDirectTransferDoesNotAffectOtherUser() public {
        uint256 idA = _createFor(alice);
        usdc.mint(bob, 3_000_000);
        vm.prank(bob);
        usdc.transfer(address(vault), 3_000_000);

        ArcVaultTypes.Challenge memory cA = vault.getChallenge(idA);
        assertEq(cA.principal, DEFAULT_DAILY);
        // Alice can still withdraw her exact principal.
        uint256 aliceBefore = usdc.balanceOf(alice);
        vm.prank(alice);
        vault.withdrawAll(idA);
        assertEq(usdc.balanceOf(alice) - aliceBefore, DEFAULT_DAILY);
    }

    // ---- G. Zero-value behavior ----

    function testRevertZeroDailyAmount() public {
        _fund(alice, DEFAULT_FEE);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.InvalidDailyAmount.selector);
        vault.createChallenge(0, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    /// @notice A challenge with zero principal cannot exist: MIN_DAILY_AMOUNT > 0.
    ///         Withdrawal of a never-deposited challenge is covered by creation test.
    function testMinDailyAmountIsAboveZero() public {
        assertGt(vault.MIN_DAILY_AMOUNT(), 0);
    }

    // ---- H. Duplicate terminal actions ----

    /// @notice Repeated withdrawal calls after terminal state all revert.
    function testRepeatedTerminalWithdrawalsAllRevert() public {
        uint256 id = _createFor(alice);
        vm.startPrank(alice);
        vault.withdrawAll(id);
        vm.expectRevert(ArcVaultErrors.ChallengeClosed.selector);
        vault.withdrawAll(id);
        vm.expectRevert(ArcVaultErrors.ChallengeClosed.selector);
        vault.withdrawAll(id);
        vm.stopPrank();
    }
}
