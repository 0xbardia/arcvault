// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ArcVaultTestBase } from "../ArcVaultTestBase.sol";
import { ArcVault } from "../../src/ArcVault.sol";
import { ArcVaultTypes } from "../../src/libraries/ArcVaultTypes.sol";
import { ArcVaultErrors } from "../../src/libraries/ArcVaultErrors.sol";
import { MockUSDC } from "../mocks/MockUSDC.sol";

/// @title ArcVaultRoleAbuse.t.sol
/// @notice Focused tests on administrative-role abuse vectors: role renunciation that
///         could brick withdrawals, two-step transfer safety, and the boundary of what
///         each compromised role can and cannot do. Reuses the shared fixtures.
contract ArcVaultRoleAbuseTest is ArcVaultTestBase {
    // ---- A. Role renunciation cannot brick user withdrawal ----

    /// @notice Owner renounces (transfers to a dead address). Users can still withdraw.
    ///         This proves role changes cannot lock user principal.
    function testOwnerRenunciationDoesNotBrickWithdrawal() public {
        uint256 id = _createFor(alice);

        // Owner transfers to a burn address.
        address burn = address(0xdead);
        vm.prank(owner);
        vault.beginOwnershipTransfer(burn);
        vm.prank(burn);
        vault.acceptOwnership();
        assertEq(vault.owner(), burn);

        // Alice can still withdraw her principal.
        uint256 before = usdc.balanceOf(alice);
        vm.prank(alice);
        vault.withdrawAll(id);
        assertEq(usdc.balanceOf(alice) - before, DEFAULT_DAILY);
    }

    /// @notice Guardian transfer completes; user withdrawal unaffected.
    function testGuardianTransferDoesNotBrickWithdrawal() public {
        uint256 id = _createFor(alice);
        address newGuardian = makeAddr("newGuardian");
        vm.prank(owner);
        vault.beginGuardianTransfer(newGuardian);
        vm.prank(newGuardian);
        vault.acceptGuardian();

        vm.prank(alice);
        vault.withdrawAll(id);
        assertEq(usdc.balanceOf(alice), DEFAULT_DAILY);
    }

    /// @notice Treasury transfer completes; accrued fees remain claimable by new treasury.
    function testTreasuryTransferDoesNotBrickFees() public {
        _createFor(alice);
        address newTreasury = makeAddr("newTreasury");
        vm.prank(owner);
        vault.beginTreasuryTransfer(newTreasury);
        vm.prank(newTreasury);
        vault.acceptTreasury();

        // New treasury can withdraw; old cannot.
        vm.prank(treasury);
        vm.expectRevert(ArcVaultErrors.UnauthorizedTreasury.selector);
        vault.withdrawPlatformFees(DEFAULT_FEE);

        vm.prank(newTreasury);
        vault.withdrawPlatformFees(DEFAULT_FEE);
        assertEq(usdc.balanceOf(newTreasury), DEFAULT_FEE);
    }

    // ---- B. Unauthorized role calls ----

    function testRevertNonOwnerCannotSetFee() public {
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.setPlatformFee(0);
    }

    function testRevertNonOwnerCannotUnpause() public {
        vm.prank(guardian);
        vault.pauseCreation();
        vm.prank(guardian);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.unpauseCreation();
    }

    function testRevertNonOwnerCannotRecoverSurplus() public {
        vm.prank(guardian);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.recoverSurplusUSDC(1);
    }

    function testRevertRandomUserCannotAcceptOwnership() public {
        vm.prank(owner);
        vault.beginOwnershipTransfer(makeAddr("nominee"));
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.acceptOwnership();
    }

    function testRevertRandomUserCannotAcceptTreasury() public {
        vm.prank(owner);
        vault.beginTreasuryTransfer(makeAddr("newT"));
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.UnauthorizedTreasury.selector);
        vault.acceptTreasury();
    }

    function testRevertRandomUserCannotAcceptGuardian() public {
        vm.prank(owner);
        vault.beginGuardianTransfer(makeAddr("newG"));
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.UnauthorizedGuardian.selector);
        vault.acceptGuardian();
    }

    // ---- C. Zero-address role assignment rejected ----

    function testRevertZeroTreasuryNominee() public {
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.ZeroAddress.selector);
        vault.beginTreasuryTransfer(address(0));
    }

    function testRevertZeroGuardianNominee() public {
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.ZeroAddress.selector);
        vault.beginGuardianTransfer(address(0));
    }

    // ---- D. Compromised owner limitations ----

    /// @notice A compromised owner cannot redirect surplus recovery to anyone but the
    ///         fixed treasury. recoverSurplusUSDC always sends to `treasury`.
    function testOwnerCannotRedirectSurplusToSelf() public {
        _createFor(alice);
        // Create a surplus.
        usdc.mint(address(vault), 5_000_000);

        uint256 ownerBefore = usdc.balanceOf(owner);
        vm.prank(owner);
        vault.recoverSurplusUSDC(5_000_000);
        // Owner got nothing; treasury got the surplus.
        assertEq(usdc.balanceOf(owner), ownerBefore);
        assertEq(usdc.balanceOf(treasury), 5_000_000);
    }

    /// @notice A compromised owner cannot drain principal via surplus: surplus is
    ///         strictly balance - principal - fees.
    function testOwnerCannotDrainPrincipalViaSurplus() public {
        _createFor(alice);
        _createFor(bob);
        // balance = 2*DEFAULT_DAILY + 2*DEFAULT_FEE; principal = 2*DEFAULT_DAILY;
        // fees = 2*DEFAULT_FEE; surplus = 0.
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.InsufficientSurplus.selector);
        vault.recoverSurplusUSDC(1);
    }

    /// @notice Owner cannot withdraw fees (only treasury can).
    function testOwnerCannotWithdrawFeesAsTreasury() public {
        _createFor(alice);
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.UnauthorizedTreasury.selector);
        vault.withdrawPlatformFees(DEFAULT_FEE);
    }

    // ---- E. Role transfer events ----

    function testOwnershipTransferEventsEmitted() public {
        address newOwner = makeAddr("newOwner");
        vm.prank(owner);
        vm.expectEmit(true, true, false, false);
        emit ArcVault.OwnershipTransferStarted(owner, newOwner);
        vault.beginOwnershipTransfer(newOwner);

        vm.prank(newOwner);
        vm.expectEmit(true, true, false, false);
        emit ArcVault.OwnershipTransferred(owner, newOwner);
        vault.acceptOwnership();
    }

    function testTreasuryTransferEventsEmitted() public {
        address newT = makeAddr("newT");
        vm.prank(owner);
        vm.expectEmit(true, true, false, false);
        emit ArcVault.TreasuryTransferStarted(treasury, newT);
        vault.beginTreasuryTransfer(newT);

        vm.prank(newT);
        vm.expectEmit(true, true, false, false);
        emit ArcVault.TreasuryTransferred(treasury, newT);
        vault.acceptTreasury();
    }

    function testGuardianTransferEventsEmitted() public {
        address newG = makeAddr("newG");
        vm.prank(owner);
        vm.expectEmit(true, true, false, false);
        emit ArcVault.GuardianTransferStarted(guardian, newG);
        vault.beginGuardianTransfer(newG);

        vm.prank(newG);
        vm.expectEmit(true, true, false, false);
        emit ArcVault.GuardianTransferred(guardian, newG);
        vault.acceptGuardian();
    }

    // ---- F. Treasury cannot over-withdraw fees ----

    /// @notice Treasury cannot withdraw more than accruedFees.
    function testRevertTreasuryExceedsAccruedFees() public {
        _createFor(alice);
        vm.prank(treasury);
        vm.expectRevert(ArcVaultErrors.InsufficientAccruedFees.selector);
        vault.withdrawPlatformFees(DEFAULT_FEE + 1);
    }

    /// @notice Treasury cannot withdraw zero.
    function testRevertTreasuryZeroWithdrawal() public {
        _createFor(alice);
        vm.prank(treasury);
        vm.expectRevert(ArcVaultErrors.ZeroAmount.selector);
        vault.withdrawPlatformFees(0);
    }
}
