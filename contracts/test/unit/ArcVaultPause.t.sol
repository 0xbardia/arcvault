// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ArcVaultTestBase } from "../ArcVaultTestBase.sol";
import { ArcVault } from "../../src/ArcVault.sol";
import { ArcVaultErrors } from "../../src/libraries/ArcVaultErrors.sol";

/// @title ArcVaultPause.t.sol
/// @notice Scoped pause flags: who can pause/unpause, what each flag blocks, and that
///         withdrawal remains callable under every pause combination.
contract ArcVaultPauseTest is ArcVaultTestBase {
    function testOwnerCanPauseCreation() public {
        vm.prank(owner);
        vault.pauseCreation();
        assertTrue(vault.creationPaused());
    }

    function testGuardianCanPauseCreation() public {
        vm.prank(guardian);
        vault.pauseCreation();
        assertTrue(vault.creationPaused());
    }

    function testRevertUnauthorizedCreationPause() public {
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.pauseCreation();
    }

    function testOwnerCanPauseDeposits() public {
        vm.prank(owner);
        vault.pauseDeposits();
        assertTrue(vault.depositsPaused());
    }

    function testGuardianCanPauseDeposits() public {
        vm.prank(guardian);
        vault.pauseDeposits();
        assertTrue(vault.depositsPaused());
    }

    function testRevertUnauthorizedDepositPause() public {
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.pauseDeposits();
    }

    function testRevertIdempotentPauseCreation() public {
        vm.prank(owner);
        vault.pauseCreation();
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.AlreadyPaused.selector);
        vault.pauseCreation();
    }

    function testRevertIdempotentPauseDeposits() public {
        vm.prank(owner);
        vault.pauseDeposits();
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.AlreadyPaused.selector);
        vault.pauseDeposits();
    }

    function testRevertUnpauseWhenNotPaused() public {
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.NotPaused.selector);
        vault.unpauseCreation();
    }

    function testRevertGuardianCannotUnpause() public {
        vm.prank(guardian);
        vault.pauseCreation();
        vm.prank(guardian);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.unpauseCreation();
    }

    function testOwnerCanUnpause() public {
        vm.prank(guardian);
        vault.pauseCreation();
        vm.prank(owner);
        vault.unpauseCreation();
        assertFalse(vault.creationPaused());
    }

    function testCreationPauseBlocksOnlyCreation() public {
        uint256 id = _createFor(alice); // created before pause
        vm.prank(owner);
        vault.pauseCreation();

        // Deposits still work.
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY);

        // Withdrawal still works.
        vm.prank(alice);
        vault.withdrawAll(id);

        // New creation reverts.
        _fund(bob, DEFAULT_DAILY + DEFAULT_FEE);
        vm.prank(bob);
        vm.expectRevert(ArcVaultErrors.CreationPaused.selector);
        vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    function testDepositPauseBlocksOnlyDeposit() public {
        uint256 id = _createFor(alice);
        vm.prank(guardian);
        vault.pauseDeposits();

        // Creation of a *new* challenge also blocked because creation includes a deposit.
        _fund(bob, DEFAULT_DAILY + DEFAULT_FEE);
        vm.prank(bob);
        vm.expectRevert(ArcVaultErrors.CreationPaused.selector);
        vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);

        // Existing deposit blocked.
        _warpDays(1);
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.DepositsPaused.selector);
        vault.depositForToday(id);

        // Withdrawal still works.
        vm.prank(alice);
        vault.withdrawAll(id);
    }

    function testViewsRemainCallableWhilePaused() public {
        uint256 id = _createFor(alice);
        vm.prank(owner);
        vault.pauseCreation();
        vm.prank(guardian);
        vault.pauseDeposits();
        // Reads unaffected.
        vault.getChallenge(id);
        vault.effectiveStatus(id);
        vault.currentDay();
        vault.contractAccounting();
        vault.getUserChallengeIds(alice, 0, 10);
    }

    function testPauseEventsEmitted() public {
        vm.prank(owner);
        vm.expectEmit(true, false, false, true);
        emit ArcVault.CreationPauseChanged(owner, true);
        vault.pauseCreation();

        vm.prank(guardian);
        vm.expectEmit(true, false, false, true);
        emit ArcVault.DepositPauseChanged(guardian, true);
        vault.pauseDeposits();
    }
}
