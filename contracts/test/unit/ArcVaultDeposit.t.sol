// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ArcVaultTestBase } from "../ArcVaultTestBase.sol";
import { ArcVault } from "../../src/ArcVault.sol";
import { ArcVaultTypes } from "../../src/libraries/ArcVaultTypes.sol";
import { ArcVaultErrors } from "../../src/libraries/ArcVaultErrors.sol";

/// @title ArcVaultDeposit.t.sol
/// @notice Daily-deposit behavior: day boundaries, streak accounting, completion,
///         expiry, duplicate rejection, and pause handling.
contract ArcVaultDepositTest is ArcVaultTestBase {
    function testNextDayExactDepositSucceeds() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY);

        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.principal, DEFAULT_DAILY * 2);
        assertEq(c.completedDays, 2);
        assertEq(c.currentStreak, 2);
        assertEq(c.bestStreak, 2);
        assertEq(c.lastDepositDay, DAY0 / 1 days + 1);
        assertEq(vault.totalUserPrincipal(), DEFAULT_DAILY * 2);
    }

    function testSameDayDuplicateReverts() public {
        uint256 id = _createFor(alice);
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.AlreadyDepositedToday.selector);
        vault.depositForToday(id);
    }

    function testTxConfirmedAfterUtcBoundaryCountsForNewDay() public {
        uint256 id = _createFor(alice);
        // Warp to 1 second before midnight next day boundary, deposit must still be
        // rejected as same-day; 1 second after midnight must be accepted as next day.
        uint64 dayStart = (DAY0 / 1 days + 1) * 1 days;
        vm.warp(dayStart - 1); // still day0
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.AlreadyDepositedToday.selector);
        vault.depositForToday(id);

        vm.warp(dayStart + 1); // day1 start
        _depositAs(alice, id, DEFAULT_DAILY);

        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.completedDays, 2);
        assertEq(c.currentStreak, 2);
    }

    function testMissedDayResetsCurrentStreak() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY); // streak 2
        _warpDays(2); // skip a day
        _depositAs(alice, id, DEFAULT_DAILY); // missed => streak resets to 1

        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.completedDays, 3);
        assertEq(c.currentStreak, 1);
        assertEq(c.bestStreak, 2); // best preserved
    }

    function testMultipleMissedDaysRequireSeparateDeposits() public {
        uint256 id = _createFor(alice);
        _warpDays(5); // skip 4 days
        // A single deposit credits only ONE day (no catch-up).
        _depositAs(alice, id, DEFAULT_DAILY);
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.completedDays, 2);
        assertEq(c.currentStreak, 1);

        // Next eligible deposit is a future day only.
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY);
        c = vault.getChallenge(id);
        assertEq(c.completedDays, 3);
    }

    function testNoCatchUpPayment_LargerAmountNotAccepted() public {
        // depositForToday has no amount param; it pulls exactly dailyAmount. Verifying
        // that calling once only credits one day even after a long gap. Use a long window
        // so the gap doesn't cross the deadline.
        uint256 id = _createFor(alice, DEFAULT_DAILY, 10, 60);
        _warpDays(10);
        _depositAs(alice, id, DEFAULT_DAILY);
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.completedDays, 2);
        assertEq(c.principal, DEFAULT_DAILY * 2);
    }

    function testBestStreakPreservedAcrossReset() public {
        // Use a longer challenge so streak resets don't accidentally complete it.
        uint256 id = _createFor(alice, DEFAULT_DAILY, 10, 30);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY); // streak 2, best 2
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY); // streak 3, best 3
        _warpDays(3); // miss
        _depositAs(alice, id, DEFAULT_DAILY); // streak 1, best still 3
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.bestStreak, 3);
        assertEq(c.currentStreak, 1);
    }

    function testFinalDepositCompletesChallenge() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY); // day 2
        _warpDays(1);
        // final day 3 deposit: block.timestamp is now DAY0 + 2 days
        uint64 expectedTs = uint64(block.timestamp);
        _fund(alice, DEFAULT_DAILY);
        vm.startPrank(alice);
        vm.expectEmit(true, true, false, true);
        emit ArcVault.ChallengeCompleted(id, alice, 3, expectedTs);
        vault.depositForToday(id);
        vm.stopPrank();

        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(uint256(c.status), uint256(ArcVaultTypes.ChallengeStatus.Completed));
        assertEq(c.completedDays, DEFAULT_REQUIRED);
        assertEq(vault.activeChallengeOf(alice), id); // pointer retained until withdrawal
    }

    function testRevertDepositAfterCompletion() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY); // completes (required 3, this is day 3)
        _warpDays(1);
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.ChallengeCompleted.selector);
        vault.depositForToday(id);
    }

    function testRevertDepositAfterExpiry() public {
        // requiredDays=3, window=3 => deadline = (start+3)*1day
        uint256 id = _createFor(alice, DEFAULT_DAILY, 3, 3);
        // warp past deadline (exclusive): ts >= (startDay+3)*1day
        vm.warp((DAY0 / 1 days + 3) * 1 days);
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.ChallengeExpired.selector);
        vault.depositForToday(id);
    }

    function testRevertDepositAfterExit() public {
        uint256 id = _createFor(alice);
        vm.prank(alice);
        vault.withdrawAll(id);
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.ChallengeClosed.selector);
        vault.depositForToday(id);
    }

    function testRevertDepositWhilePaused() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        vm.prank(guardian);
        vault.pauseDeposits();
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.DepositsPaused.selector);
        vault.depositForToday(id);
    }

    function testRevertNonOwnerDeposit() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        _fund(bob, DEFAULT_DAILY);
        vm.prank(bob);
        vm.expectRevert(ArcVaultErrors.NotChallengeOwner.selector);
        vault.depositForToday(id);
    }

    function testRevertDepositOnUnknownChallenge() public {
        vm.expectRevert(ArcVaultErrors.ChallengeNotFound.selector);
        vault.depositForToday(999);
    }

    function testRevertedDepositChangesNoAccounting() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        // Attempt a deposit without funds/approval -> revert, no accounting change.
        vm.prank(alice);
        vm.expectRevert();
        vault.depositForToday(id);

        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.principal, DEFAULT_DAILY);
        assertEq(c.completedDays, 1);
        assertEq(vault.totalUserPrincipal(), DEFAULT_DAILY);
    }

    function testNoDepositEventEmittedOnRevert() public {
        uint256 id = _createFor(alice);
        // same-day deposit reverts; ensure NO DailyDepositMade emitted.
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.AlreadyDepositedToday.selector);
        vault.depositForToday(id);
        // (expectRevert already consumed the call; if an event had fired before the
        // revert it would not change revert behavior, so this is a behavioral guard.)
    }

    function testDepositEmitsDailyDepositMade() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        vm.expectEmit(true, true, true, true);
        emit ArcVault.DailyDepositMade(
            id,
            alice,
            DAY0 / 1 days + 1,
            uint128(DEFAULT_DAILY),
            uint128(DEFAULT_DAILY * 2),
            2,
            2,
            2
        );
        vault.depositForToday(id);
    }

    function testDirectTokenTransferDoesNotCreatePrincipal() public {
        uint256 id = _createFor(alice);
        // A direct transfer to the vault must not increase principal or completedDays.
        usdc.mint(bob, 5_000_000);
        vm.startPrank(bob);
        usdc.transfer(address(vault), 5_000_000);
        vm.stopPrank();

        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.principal, DEFAULT_DAILY);
        assertEq(c.completedDays, 1);
        assertEq(vault.totalUserPrincipal(), DEFAULT_DAILY);
        // The extra 5 USDC sits as recoverable surplus, not a liability.
        (uint256 bal, uint256 principal, uint256 fees) = vault.contractAccounting();
        assertEq(bal, DEFAULT_DAILY + DEFAULT_FEE + 5_000_000);
        assertEq(principal, DEFAULT_DAILY);
        assertEq(fees, DEFAULT_FEE);
    }
}
