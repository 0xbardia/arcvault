// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ArcVaultTestBase } from "../ArcVaultTestBase.sol";
import { ArcVault } from "../../src/ArcVault.sol";
import { ArcVaultTypes } from "../../src/libraries/ArcVaultTypes.sol";
import { ArcVaultErrors } from "../../src/libraries/ArcVaultErrors.sol";

/// @title ArcVaultFees.t.sol
/// @notice Platform-fee accounting: creation fee collection, fee cap enforcement, fee
///         updates, treasury withdrawal bounds, and solvency preservation.
contract ArcVaultFeesTest is ArcVaultTestBase {
    function testCreationFeeCollectedSeparately() public {
        _createFor(alice);
        assertEq(vault.accruedFees(), DEFAULT_FEE);
        assertEq(vault.totalUserPrincipal(), DEFAULT_DAILY);
        assertEq(usdc.balanceOf(address(vault)), DEFAULT_DAILY + DEFAULT_FEE);
    }

    function testZeroFeeModeWorks() public {
        // Deploy a vault with zero initial fee.
        ArcVault zeroVault = new ArcVault(address(usdc), owner, guardian, treasury, 0);
        usdc.mint(alice, DEFAULT_DAILY);
        vm.startPrank(alice);
        usdc.approve(address(zeroVault), DEFAULT_DAILY);
        zeroVault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_WINDOW, 0);
        vm.stopPrank();
        assertEq(zeroVault.accruedFees(), 0);
        assertEq(zeroVault.totalUserPrincipal(), DEFAULT_DAILY);
    }

    function testFeeUpdateWithinCapSucceeds() public {
        vm.prank(owner);
        vm.expectEmit(true, false, false, true);
        emit ArcVault.PlatformFeeUpdated(owner, DEFAULT_FEE, 500_000);
        vault.setPlatformFee(500_000);
        assertEq(vault.platformFee(), 500_000);
    }

    function testRevertFeeAboveCap() public {
        uint256 cap = vault.MAX_FEE();
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.FeeExceedsMaximum.selector);
        vault.setPlatformFee(cap + 1);
    }

    function testFeeAtCapBoundarySucceeds() public {
        uint256 cap = vault.MAX_FEE();
        vm.prank(owner);
        vault.setPlatformFee(cap);
        assertEq(vault.platformFee(), cap);
    }

    function testRevertUnauthorizedFeeUpdate() public {
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.setPlatformFee(0);
        vm.prank(guardian);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.setPlatformFee(0);
        vm.prank(treasury);
        vm.expectRevert(ArcVaultErrors.Unauthorized.selector);
        vault.setPlatformFee(0);
    }

    function testFeeUpdateEmitsOldAndNew() public {
        vm.prank(owner);
        vm.expectEmit(true, false, false, true);
        emit ArcVault.PlatformFeeUpdated(owner, DEFAULT_FEE, 100_000);
        vault.setPlatformFee(100_000);
    }

    function testFeeChangeDoesNotAlterExistingChallenge() public {
        uint256 id = _createFor(alice);
        vm.prank(owner);
        vault.setPlatformFee(900_000); // change fee

        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.principal, DEFAULT_DAILY); // principal unchanged
        assertEq(c.dailyAmount, DEFAULT_DAILY);
        assertEq(vault.totalUserPrincipal(), DEFAULT_DAILY);
        assertEq(vault.accruedFees(), DEFAULT_FEE); // only the OLD fee was accrued
    }

    function testTreasuryWithdrawsAccruedFeesOnly() public {
        _createFor(alice);
        uint256 before = usdc.balanceOf(treasury);
        vm.prank(treasury);
        vault.withdrawPlatformFees(DEFAULT_FEE);
        assertEq(usdc.balanceOf(treasury) - before, DEFAULT_FEE);
        assertEq(vault.accruedFees(), 0);
        // Principal untouched.
        assertEq(vault.totalUserPrincipal(), DEFAULT_DAILY);
        assertEq(usdc.balanceOf(address(vault)), DEFAULT_DAILY);
    }

    function testRevertExcessiveTreasuryWithdrawal() public {
        _createFor(alice);
        vm.prank(treasury);
        vm.expectRevert(ArcVaultErrors.InsufficientAccruedFees.selector);
        vault.withdrawPlatformFees(DEFAULT_FEE + 1);
    }

    function testRevertUnauthorizedTreasuryWithdrawal() public {
        _createFor(alice);
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.UnauthorizedTreasury.selector);
        vault.withdrawPlatformFees(DEFAULT_FEE);
        vm.prank(alice);
        vm.expectRevert(ArcVaultErrors.UnauthorizedTreasury.selector);
        vault.withdrawPlatformFees(DEFAULT_FEE);
    }

    function testRevertZeroTreasuryWithdrawal() public {
        _createFor(alice);
        vm.prank(treasury);
        vm.expectRevert(ArcVaultErrors.ZeroAmount.selector);
        vault.withdrawPlatformFees(0);
    }

    function testTreasuryWithdrawalCannotTouchPrincipal() public {
        _createFor(alice);
        vm.prank(treasury);
        vault.withdrawPlatformFees(DEFAULT_FEE);
        // Principal liability intact and tokens backing principal remain.
        assertEq(vault.totalUserPrincipal(), DEFAULT_DAILY);
        assertEq(usdc.balanceOf(address(vault)), DEFAULT_DAILY);
    }

    function testTreasuryWithdrawalPreservesSolvency() public {
        _createFor(alice);
        vm.prank(treasury);
        vault.withdrawPlatformFees(DEFAULT_FEE);
        (uint256 bal, uint256 principal, uint256 fees) = vault.contractAccounting();
        assertGe(bal, principal + fees, "solvency invariant");
    }

    function testRevertZeroTreasuryAddressRejected() public {
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.ZeroAddress.selector);
        vault.beginTreasuryTransfer(address(0));
    }

    function testTwoStepTreasuryTransfer() public {
        address newTreasury = makeAddr("newTreasury");
        vm.prank(owner);
        vm.expectEmit(true, true, false, false);
        emit ArcVault.TreasuryTransferStarted(treasury, newTreasury);
        vault.beginTreasuryTransfer(newTreasury);

        // Pending treasury has no withdrawal authority yet.
        vm.prank(newTreasury);
        vm.expectRevert(ArcVaultErrors.UnauthorizedTreasury.selector);
        vault.withdrawPlatformFees(0); // (0 also fails ZeroAmount, but treasury check first)
        // Note: UnauthorizedTreasury is checked first in our impl. Confirm:
        _createFor(alice);
        vm.prank(newTreasury);
        vm.expectRevert(ArcVaultErrors.UnauthorizedTreasury.selector);
        vault.withdrawPlatformFees(1);

        // Accept.
        vm.prank(newTreasury);
        vm.expectEmit(true, true, false, false);
        emit ArcVault.TreasuryTransferred(treasury, newTreasury);
        vault.acceptTreasury();
        assertEq(vault.treasury(), newTreasury);
        assertEq(vault.pendingTreasury(), address(0));
    }
}
