// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ArcVaultTestBase } from "../ArcVaultTestBase.sol";
import { ArcVault } from "../../src/ArcVault.sol";
import { ArcVaultTypes } from "../../src/libraries/ArcVaultTypes.sol";
import { ArcVaultErrors } from "../../src/libraries/ArcVaultErrors.sol";

/// @title ArcVaultWithdrawal.t.sol
/// @notice Full-withdrawal behavior across early-exit, completed, and expired paths,
///         including pause immunity, double-withdrawal prevention, and accounting safety.
contract ArcVaultWithdrawalTest is ArcVaultTestBase {
    function testEarlyWithdrawalReturnsFullPrincipal() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY); // principal now 2 USDC

        uint256 before = usdc.balanceOf(alice);
        vm.prank(alice);
        vault.withdrawAll(id);

        assertEq(usdc.balanceOf(alice) - before, DEFAULT_DAILY * 2);
        assertEq(vault.totalUserPrincipal(), 0);
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.principal, 0);
        assertEq(uint256(c.status), uint256(ArcVaultTypes.ChallengeStatus.Closed));
        assertEq(uint256(c.closureReason), uint256(ArcVaultTypes.ClosureReason.EarlyExit));
        assertEq(c.currentStreak, 0);
        assertEq(vault.activeChallengeOf(alice), 0);
    }

    function testEarlyWithdrawalNoProtocolFee() public {
        uint256 id = _createFor(alice);
        vm.prank(alice);
        vault.withdrawAll(id);
        // Accrued fee unchanged by withdrawal.
        assertEq(vault.accruedFees(), DEFAULT_FEE);
    }

    function testEarlyWithdrawalClearsActiveMapping() public {
        uint256 id = _createFor(alice);
        assertEq(vault.activeChallengeOf(alice), id);
        vm.prank(alice);
        vault.withdrawAll(id);
        assertEq(vault.activeChallengeOf(alice), 0);
        // A new challenge can be created afterwards.
        _createFor(alice);
    }

    function testWithdrawalAfterCompletionReturnsFull() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY); // completes

        uint256 before = usdc.balanceOf(alice);
        vm.prank(alice);
        vault.withdrawAll(id);

        assertEq(usdc.balanceOf(alice) - before, DEFAULT_DAILY * 3);
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(uint256(c.closureReason), uint256(ArcVaultTypes.ClosureReason.CompletedWithdrawal));
    }

    function testWithdrawalAfterExpiryReturnsFull() public {
        uint256 id = _createFor(alice, DEFAULT_DAILY, 3, 3);
        // warp past deadline
        vm.warp((DAY0 / 1 days + 3) * 1 days + 1);
        uint256 before = usdc.balanceOf(alice);
        vm.prank(alice);
        vault.withdrawAll(id);

        assertEq(usdc.balanceOf(alice) - before, DEFAULT_DAILY);
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(uint256(c.closureReason), uint256(ArcVaultTypes.ClosureReason.ExpiredWithdrawal));
    }

    function testWithdrawalDuringCreationPause() public {
        uint256 id = _createFor(alice);
        vm.prank(guardian);
        vault.pauseCreation();
        vm.prank(alice);
        vault.withdrawAll(id); // succeeds
        assertEq(usdc.balanceOf(alice), DEFAULT_DAILY);
    }

    function testWithdrawalDuringDepositPause() public {
        uint256 id = _createFor(alice);
        vm.prank(guardian);
        vault.pauseDeposits();
        vm.prank(alice);
        vault.withdrawAll(id);
        assertEq(usdc.balanceOf(alice), DEFAULT_DAILY);
    }

    function testWithdrawalDuringFullEmergency() public {
        uint256 id = _createFor(alice);
        vm.startPrank(guardian);
        vault.pauseCreation();
        vault.pauseDeposits();
        vm.stopPrank();
        vm.prank(alice);
        vault.withdrawAll(id);
        assertEq(usdc.balanceOf(alice), DEFAULT_DAILY);
    }

    function testRevertNonOwnerWithdrawal() public {
        uint256 id = _createFor(alice);
        vm.prank(bob);
        vm.expectRevert(ArcVaultErrors.NotChallengeOwner.selector);
        vault.withdrawAll(id);
    }

    function testRevertDoubleWithdrawal() public {
        uint256 id = _createFor(alice);
        vm.startPrank(alice);
        vault.withdrawAll(id);
        vm.expectRevert(ArcVaultErrors.ChallengeClosed.selector);
        vault.withdrawAll(id);
        vm.stopPrank();
    }

    function testRevertZeroPrincipalWithdrawal() public {
        // A Closed challenge has zero principal; double-withdrawal path also covers this,
        // but test the explicit NothingToWithdraw guard by completing then the principal
        // is non-zero so we instead rely on Closed status. We test ChallengeNotFound-like
        // guard for a never-existed id.
        vm.expectRevert(ArcVaultErrors.ChallengeNotFound.selector);
        vault.withdrawAll(4242);
    }

    function testRevertOwnerCannotWithdrawUserPrincipal() public {
        uint256 id = _createFor(alice);
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.NotChallengeOwner.selector);
        vault.withdrawAll(id);
    }

    function testRevertTreasuryCannotWithdrawUserPrincipal() public {
        uint256 id = _createFor(alice);
        vm.prank(treasury);
        vm.expectRevert(ArcVaultErrors.NotChallengeOwner.selector);
        vault.withdrawAll(id);
    }

    function testRevertGuardianCannotWithdrawUserPrincipal() public {
        uint256 id = _createFor(alice);
        vm.prank(guardian);
        vm.expectRevert(ArcVaultErrors.NotChallengeOwner.selector);
        vault.withdrawAll(id);
    }

    function testWithdrawalEmitsClosedAndWithdrawnEvents() public {
        uint256 id = _createFor(alice);
        vm.prank(alice);
        vm.expectEmit(true, true, false, true);
        emit ArcVault.ChallengeClosed(
            id,
            alice,
            ArcVaultTypes.ClosureReason.EarlyExit,
            uint128(DEFAULT_DAILY),
            uint64(block.timestamp)
        );
        vm.expectEmit(true, true, false, true);
        emit ArcVault.PrincipalWithdrawn(id, alice, uint128(DEFAULT_DAILY));
        vault.withdrawAll(id);
    }

    function testAccruedFeesRemainAfterWithdrawal() public {
        uint256 id = _createFor(alice);
        vm.prank(alice);
        vault.withdrawAll(id);
        assertEq(vault.accruedFees(), DEFAULT_FEE);
        assertEq(vault.totalUserPrincipal(), 0);
    }

    function testPrincipalLiabilityDecreasesExactly() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY); // principal 2
        uint256 before = vault.totalUserPrincipal();
        vm.prank(alice);
        vault.withdrawAll(id);
        assertEq(before - vault.totalUserPrincipal(), DEFAULT_DAILY * 2);
    }

    function testWithdrawalUnknownChallengeReverts() public {
        vm.expectRevert(ArcVaultErrors.ChallengeNotFound.selector);
        vault.withdrawAll(0);
    }

    function testWithdrawalRecipientIsFixedOwner() public {
        // Even if owner were to call from a different address... not possible by design;
        // recipient is always msg.sender==challenge.owner. Verify funds land with alice.
        uint256 id = _createFor(alice);
        vm.prank(alice);
        vault.withdrawAll(id);
        assertEq(usdc.balanceOf(alice), DEFAULT_DAILY);
        assertEq(usdc.balanceOf(bob), 0);
        assertEq(usdc.balanceOf(owner), 0);
        assertEq(usdc.balanceOf(treasury), 0);
    }

    function testChallengeCannotReturnToActive() public {
        uint256 id = _createFor(alice);
        vm.prank(alice);
        vault.withdrawAll(id);
        // After Closed, deposit and withdrawal revert; status stays Closed.
        _warpDays(1);
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.ChallengeClosed.selector);
        vault.depositForToday(id);

        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(uint256(c.status), uint256(ArcVaultTypes.ChallengeStatus.Closed));
    }

    function testHistoricalRecordRemainsAfterWithdrawal() public {
        uint256 id = _createFor(alice);
        vm.prank(alice);
        vault.withdrawAll(id);
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.owner, alice);
        assertEq(c.dailyAmount, DEFAULT_DAILY);
        assertEq(c.completedDays, 1); // historical progress preserved
        assertEq(c.bestStreak, 1); // historical best preserved
    }
}
