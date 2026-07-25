// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ArcVaultTestBase } from "../ArcVaultTestBase.sol";
import { ArcVault } from "../../src/ArcVault.sol";
import { MockUSDC } from "../mocks/MockUSDC.sol";
import { ArcVaultTypes } from "../../src/libraries/ArcVaultTypes.sol";
import { ArcVaultErrors } from "../../src/libraries/ArcVaultErrors.sol";

/// @title ArcVaultEvents.t.sol
/// @notice Canonical event coverage: exactly one deposit-accounting event per deposit,
///         challenge-created carries first-deposit data, and recovery events fire.
contract ArcVaultEventsTest is ArcVaultTestBase {
    function testChallengeCreatedCarriesFirstDepositAndFee() public {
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

    function testExactlyOneDepositEventPerDeposit() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        // Single expectEmit for DailyDepositMade; no second deposit event expected.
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

    function testCompletionEmitsAdditionalCompletedEvent() public {
        uint256 id = _createFor(alice);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY);
        _warpDays(1);
        _fund(alice, DEFAULT_DAILY);
        vm.prank(alice);
        vm.expectEmit(true, true, false, true);
        emit ArcVault.DailyDepositMade(
            id,
            alice,
            DAY0 / 1 days + 2,
            uint128(DEFAULT_DAILY),
            uint128(DEFAULT_DAILY * 3),
            3,
            3,
            3
        );
        vm.expectEmit(true, true, false, true);
        emit ArcVault.ChallengeCompleted(id, alice, 3, uint64(block.timestamp));
        vault.depositForToday(id);
    }

    function testWithdrawalEmitsClosedAndWithdrawn() public {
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

    function testFeesWithdrawnEvent() public {
        _createFor(alice);
        vm.prank(treasury);
        vm.expectEmit(true, false, false, true);
        emit ArcVault.FeesWithdrawn(treasury, DEFAULT_FEE, 0);
        vault.withdrawPlatformFees(DEFAULT_FEE);
    }

    function testRecoveryEventsUnsupportedToken() public {
        // Deploy a fake unsupported token via MockUSDC (second instance).
        MockUSDC fake = new MockUSDC();
        fake.mint(address(vault), 1_000_000);
        vm.prank(owner);
        vm.expectEmit(true, true, false, true);
        emit ArcVault.AssetRecovered(
            address(fake), treasury, 1_000_000, ArcVaultTypes.AssetClass.UnsupportedToken
        );
        vault.recoverUnsupportedToken(address(fake), 1_000_000);
        assertEq(fake.balanceOf(treasury), 1_000_000);
    }

    function testRecoveryEventSurplusUSDC() public {
        // Send surplus USDC directly to the vault.
        usdc.mint(address(vault), 2_000_000);
        vm.prank(owner);
        vm.expectEmit(true, true, false, true);
        emit ArcVault.AssetRecovered(
            address(usdc), treasury, 2_000_000, ArcVaultTypes.AssetClass.SurplusUSDC
        );
        vault.recoverSurplusUSDC(2_000_000);
        assertEq(usdc.balanceOf(treasury), 2_000_000);
    }

    function testRevertRecoverSupportedTokenViaUnsupportedPath() public {
        usdc.mint(address(vault), 1);
        vm.prank(owner);
        vm.expectRevert(ArcVaultErrors.CannotRecoverSupportedToken.selector);
        vault.recoverUnsupportedToken(address(usdc), 1);
    }
}
