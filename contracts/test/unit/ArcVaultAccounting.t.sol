// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ArcVaultTestBase } from "../ArcVaultTestBase.sol";
import { ArcVault } from "../../src/ArcVault.sol";
import { MockUSDC } from "../mocks/MockUSDC.sol";
import { ArcVaultTypes } from "../../src/libraries/ArcVaultTypes.sol";
import { ArcVaultErrors } from "../../src/libraries/ArcVaultErrors.sol";

/// @title ArcVaultAccounting.t.sol
/// @notice Accounting invariants: solvency, principal/liability equality, direct-transfer
///         no-credit, surplus behavior, and native-token rejection.
contract ArcVaultAccountingTest is ArcVaultTestBase {
    function testTokenBalanceMatchesPrincipalPlusFees() public {
        _createFor(alice);
        _createFor(bob);
        (uint256 bal, uint256 principal, uint256 fees) = vault.contractAccounting();
        assertEq(bal, principal + fees);
    }

    function testPrincipalLiabilityEqualsSumOfChallenges() public {
        uint256 id1 = _createFor(alice);
        uint256 id2 = _createFor(bob);
        uint256 sum = vault.getChallenge(id1).principal + vault.getChallenge(id2).principal;
        assertEq(vault.totalUserPrincipal(), sum);
    }

    function testTreasuryWithdrawalDoesNotCreateInsolvency() public {
        _createFor(alice);
        vm.prank(treasury);
        vault.withdrawPlatformFees(DEFAULT_FEE);
        (uint256 bal, uint256 principal, uint256 fees) = vault.contractAccounting();
        assertGe(bal, principal + fees);
    }

    function testDirectTransferDoesNotCreatePrincipal() public {
        uint256 id = _createFor(alice);
        uint256 principalBefore = vault.totalUserPrincipal();
        usdc.mint(bob, 3_000_000);
        vm.prank(bob);
        usdc.transfer(address(vault), 3_000_000);
        assertEq(vault.totalUserPrincipal(), principalBefore);
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.principal, DEFAULT_DAILY);
    }

    function testDirectTransferDoesNotIncrementCompletedDays() public {
        uint256 id = _createFor(alice);
        usdc.mint(bob, 3_000_000);
        vm.prank(bob);
        usdc.transfer(address(vault), 3_000_000);
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.completedDays, 1);
    }

    function testSurplusRecoveryBound() public {
        _createFor(alice); // vault holds 1 USDC principal + 0.025 fee
        // Surplus = balance - principal - fees = 0 initially.
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.InsufficientSurplus.selector);
        vault.recoverSurplusUSDC(1);

        // Add surplus via direct transfer.
        usdc.mint(address(vault), 5_000_000);
        // Recover exactly the surplus.
        vm.prank(owner);
        vault.recoverSurplusUSDC(5_000_000);
        assertEq(usdc.balanceOf(treasury), 5_000_000);

        // Trying to recover 1 more now reverts (no surplus left).
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.InsufficientSurplus.selector);
        vault.recoverSurplusUSDC(1);
    }

    function testSurplusRecoveryCannotTouchLiabilities() public {
        _createFor(alice);
        _createFor(bob);
        // Try to recover an amount larger than surplus (would dip into principal).
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.InsufficientSurplus.selector);
        vault.recoverSurplusUSDC(1);
    }

    function testRevertNativeTokenSend() public {
        // A normal native transfer to the vault must revert.
        (bool ok,) = address(vault).call{ value: 1 ether }("");
        assertFalse(ok);
    }

    function testReceiveReverts() public {
        // A native send through receive/fallback must revert. The low-level call returns
        // ok=false on revert; we assert that and that no balance was accepted.
        (bool ok,) = address(vault).call{ value: 1 }("");
        assertFalse(ok);
        assertEq(address(vault).balance, 0);
    }

    function testRevertRecoverUnsupportedTokenZeroAmount() public {
        MockUSDC fake = new MockUSDC();
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.ZeroAmount.selector);
        vault.recoverUnsupportedToken(address(fake), 0);
    }

    function testRevertRecoverUnsupportedTokenInsufficientBalance() public {
        MockUSDC fake = new MockUSDC();
        // vault holds none of `fake`.
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.InsufficientBalance.selector);
        vault.recoverUnsupportedToken(address(fake), 1);
    }

    function testForcedNativeRecoveryToTreasury() public {
        // Force native into the vault via selfdestruct (bypasses receive/fallback).
        Helper selfdestructor = new Helper();
        vm.deal(address(selfdestructor), 1 ether);
        selfdestructor.force(address(vault));
        assertEq(address(vault).balance, 1 ether);

        vm.prank(owner);
        vault.recoverForcedNative(1 ether);
        assertEq(address(treasury).balance, 1 ether);
    }

    function testRevertRecoverForcedNativeZero() public {
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.ZeroAmount.selector);
        vault.recoverForcedNative(0);
    }
}

/// @dev Throwaway helper to force native into the vault via selfdestruct, since
///      receive/fallback revert normal sends. selfdestruct is the only way native can
///      arrive post-construction.
contract Helper {
    function force(address to) external {
        selfdestruct(payable(to));
    }
}
