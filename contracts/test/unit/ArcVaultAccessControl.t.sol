// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ArcVaultTestBase } from "../ArcVaultTestBase.sol";
import { ArcVault } from "../../src/ArcVault.sol";
import { ArcVaultErrors } from "../../src/libraries/ArcVaultErrors.sol";

/// @title ArcVaultAccessControl.t.sol
/// @notice Role boundaries: owner/guardian/treasury can each do exactly their approved
///         actions and nothing more; two-step transfers work; zero addresses rejected.
contract ArcVaultAccessControlTest is ArcVaultTestBase {
    // ---- Owner boundaries ---------------------------------------------------

    function testOwnerCanSetFee() public {
        vm.prank(owner);
        vault.setPlatformFee(0);
        assertEq(vault.platformFee(), 0);
    }

    function testOwnerCannotWithdrawUserPrincipal() public {
        uint256 id = _createFor(alice);
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.NotChallengeOwner.selector);
        vault.withdrawAll(id);
    }

    function testOwnerCannotWithdrawFees() public {
        _createFor(alice);
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.UnauthorizedTreasury.selector);
        vault.withdrawPlatformFees(DEFAULT_FEE);
    }

    // ---- Guardian boundaries ------------------------------------------------

    function testGuardianCanPause() public {
        vm.startPrank(guardian);
        vault.pauseCreation();
        vault.pauseDeposits();
        vm.stopPrank();
        assertTrue(vault.creationPaused());
        assertTrue(vault.depositsPaused());
    }

    function testGuardianCannotUnpause() public {
        vm.prank(guardian);
        vault.pauseCreation();
        vm.prank(guardian);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.unpauseCreation();
    }

    function testGuardianCannotSetFee() public {
        vm.prank(guardian);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.setPlatformFee(0);
    }

    function testGuardianCannotWithdrawFees() public {
        _createFor(alice);
        vm.prank(guardian);
        vm.expectRevert(ArcVaultErrors.UnauthorizedTreasury.selector);
        vault.withdrawPlatformFees(DEFAULT_FEE);
    }

    function testGuardianCannotWithdrawPrincipal() public {
        uint256 id = _createFor(alice);
        vm.prank(guardian);
        vm.expectRevert(ArcVaultErrors.NotChallengeOwner.selector);
        vault.withdrawAll(id);
    }

    function testGuardianCannotRecover() public {
        vm.prank(guardian);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.recoverForcedNative(0);
    }

    // ---- Treasury boundaries ------------------------------------------------

    function testTreasuryCanWithdrawFees() public {
        _createFor(alice);
        vm.prank(treasury);
        vault.withdrawPlatformFees(DEFAULT_FEE);
    }

    function testTreasuryCannotSetFee() public {
        vm.prank(treasury);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.setPlatformFee(0);
    }

    function testTreasuryCannotPause() public {
        vm.prank(treasury);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.pauseCreation();
    }

    function testTreasuryCannotWithdrawPrincipal() public {
        uint256 id = _createFor(alice);
        vm.prank(treasury);
        vm.expectRevert(ArcVaultErrors.NotChallengeOwner.selector);
        vault.withdrawAll(id);
    }

    // ---- Zero role addresses ------------------------------------------------

    function testRevertConstructorZeroToken() public {
        vm.expectRevert(ArcVaultErrors.ZeroAddress.selector);
        new ArcVault(address(0), owner, guardian, treasury, DEFAULT_FEE);
    }

    function testRevertConstructorZeroOwner() public {
        vm.expectRevert(ArcVaultErrors.ZeroAddress.selector);
        new ArcVault(address(usdc), address(0), guardian, treasury, DEFAULT_FEE);
    }

    function testRevertConstructorZeroGuardian() public {
        vm.expectRevert(ArcVaultErrors.ZeroAddress.selector);
        new ArcVault(address(usdc), owner, address(0), treasury, DEFAULT_FEE);
    }

    function testRevertConstructorZeroTreasury() public {
        vm.expectRevert(ArcVaultErrors.ZeroAddress.selector);
        new ArcVault(address(usdc), owner, guardian, address(0), DEFAULT_FEE);
    }

    function testRevertConstructorIdenticalRoles() public {
        // Production roles MUST be distinct.
        vm.expectRevert(ArcVaultErrors.ZeroAddress.selector);
        new ArcVault(address(usdc), owner, owner, treasury, DEFAULT_FEE);
    }

    function testRevertConstructorFeeAboveCap() public {
        uint256 overCap = vault.MAX_FEE() + 1;
        vm.expectRevert(ArcVaultErrors.FeeExceedsMaximum.selector);
        new ArcVault(address(usdc), owner, guardian, treasury, overCap);
    }

    // ---- Two-step ownership transfer ---------------------------------------

    function testTwoStepOwnershipTransfer() public {
        address newOwner = makeAddr("newOwner");
        vm.prank(owner);
        vm.expectEmit(true, true, false, false);
        emit ArcVault.OwnershipTransferStarted(owner, newOwner);
        vault.beginOwnershipTransfer(newOwner);

        // Old owner retains authority until acceptance.
        vm.prank(owner);
        vault.setPlatformFee(100_000);

        // Pending owner has no authority yet.
        vm.prank(newOwner);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.setPlatformFee(0);

        vm.prank(newOwner);
        vm.expectEmit(true, true, false, false);
        emit ArcVault.OwnershipTransferred(owner, newOwner);
        vault.acceptOwnership();
        assertEq(vault.owner(), newOwner);
        assertEq(vault.pendingOwner(), address(0));

        // Old owner now has no authority.
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.setPlatformFee(0);
    }

    function testRevertNonOwnerCannotBeginOwnershipTransfer() public {
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.beginOwnershipTransfer(alice);
    }

    function testRevertZeroOwnershipNominee() public {
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.ZeroAddress.selector);
        vault.beginOwnershipTransfer(address(0));
    }

    // ---- Two-step guardian transfer ----------------------------------------

    function testTwoStepGuardianTransfer() public {
        address newGuardian = makeAddr("newGuardian");
        vm.prank(owner);
        vault.beginGuardianTransfer(newGuardian);
        vm.prank(newGuardian);
        vault.acceptGuardian();
        assertEq(vault.guardian(), newGuardian);
        // Old guardian loses pause authority.
        vm.prank(guardian);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.pauseCreation();
    }
}
