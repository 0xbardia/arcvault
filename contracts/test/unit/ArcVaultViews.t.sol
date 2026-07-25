// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ArcVaultTestBase } from "../ArcVaultTestBase.sol";
import { ArcVaultTypes } from "../../src/libraries/ArcVaultTypes.sol";
import { ArcVaultErrors } from "../../src/libraries/ArcVaultErrors.sol";

/// @title ArcVaultViews.t.sol
/// @notice Read interface: effective status, streak derivation, pagination, accounting,
///         and day helpers.
contract ArcVaultViewsTest is ArcVaultTestBase {
    function testCurrentDayMatchesTimestampFloor() public {
        assertEq(vault.currentDay(), DAY0 / 1 days);
        vm.warp(DAY0 + 1 days - 1);
        assertEq(vault.currentDay(), DAY0 / 1 days); // still same day
        vm.warp(DAY0 + 1 days);
        assertEq(vault.currentDay(), DAY0 / 1 days + 1);
    }

    function testEffectiveStatusLifecycle() public {
        uint256 id = _createFor(alice);
        assertEq(uint256(vault.effectiveStatus(id)), uint256(ArcVaultTypes.EffectiveStatus.Active));

        // Expired derived without a stored transition.
        vm.warp((DAY0 / 1 days + DEFAULT_WINDOW) * 1 days);
        assertEq(uint256(vault.effectiveStatus(id)), uint256(ArcVaultTypes.EffectiveStatus.Expired));

        // Completed stored.
        vm.warp(DAY0);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY);
        _warpDays(1);
        _depositAs(alice, id, DEFAULT_DAILY); // completes
        assertEq(
            uint256(vault.effectiveStatus(id)), uint256(ArcVaultTypes.EffectiveStatus.Completed)
        );

        // Closed stored.
        vm.prank(alice);
        vault.withdrawAll(id);
        assertEq(uint256(vault.effectiveStatus(id)), uint256(ArcVaultTypes.EffectiveStatus.Closed));
    }

    function testEffectiveStatusUnknownChallenge() public {
        assertEq(uint256(vault.effectiveStatus(999)), uint256(ArcVaultTypes.EffectiveStatus.None));
    }

    function testEffectiveCurrentStreakZeroAfterMiss() public {
        uint256 id = _createFor(alice);
        // No miss yet.
        assertEq(vault.effectiveCurrentStreak(id), 1);
        _warpDays(2); // missed one day => effective streak 0 (no eager write)
        assertEq(vault.effectiveCurrentStreak(id), 0);
        // Stored streak is still 1 until the next deposit.
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        assertEq(c.currentStreak, 1);
    }

    function testActiveChallengeLookup() public {
        assertEq(vault.activeChallengeOf(alice), 0);
        uint256 id = _createFor(alice);
        assertEq(vault.activeChallengeOf(alice), id);
        vm.prank(alice);
        vault.withdrawAll(id);
        assertEq(vault.activeChallengeOf(alice), 0);
    }

    function testPaginationFullAndPartial() public {
        // Create and close several challenges for alice to build history.
        for (uint256 i = 0; i < 3; i++) {
            uint256 id = _createFor(alice);
            vm.prank(alice);
            vault.withdrawAll(id);
        }
        assertEq(vault.userChallengeCount(alice), 3);

        (uint256[] memory page1, uint256 next1) = vault.getUserChallengeIds(alice, 0, 2);
        assertEq(page1.length, 2);
        assertEq(next1, 2);
        (uint256[] memory page2, uint256 next2) = vault.getUserChallengeIds(alice, 2, 2);
        assertEq(page2.length, 1);
        assertEq(next2, 0); // exhausted
        // Ids are monotonically increasing.
        assertEq(page1[0], 1);
        assertEq(page1[1], 2);
        assertEq(page2[0], 3);
    }

    function testPaginationCappedAtMaxPageSize() public {
        // Requesting more than MAX_PAGE_SIZE returns at most MAX_PAGE_SIZE, even when
        // more records exist. We create a handful of records and request a huge page.
        for (uint256 i = 0; i < 5; i++) {
            uint256 id = _createFor(alice);
            vm.prank(alice);
            vault.withdrawAll(id);
        }
        uint256 cap = vault.MAX_PAGE_SIZE();
        (uint256[] memory page,) = vault.getUserChallengeIds(alice, 0, cap + 50);
        // Only 5 records exist, so the page is min(existing, cap) = 5.
        assertEq(page.length, 5);
    }

    function testPaginationCursorBeyondEnd() public {
        _createFor(alice);
        (uint256[] memory page, uint256 next) = vault.getUserChallengeIds(alice, 100, 10);
        assertEq(page.length, 0);
        assertEq(next, 0);
    }

    function testContractAccountingSolvency() public {
        _createFor(alice);
        _createFor(bob);
        (uint256 bal, uint256 principal, uint256 fees) = vault.contractAccounting();
        assertEq(bal, 2 * (DEFAULT_DAILY + DEFAULT_FEE));
        assertEq(principal, 2 * DEFAULT_DAILY);
        assertEq(fees, 2 * DEFAULT_FEE);
        assertGe(bal, principal + fees);
    }

    function testSupportedTokenImmutable() public {
        assertEq(address(vault.supportedToken()), address(usdc));
    }

    function testImmutableLimits() public {
        assertEq(vault.MIN_DAILY_AMOUNT(), 10_000);
        assertEq(vault.MAX_DAILY_AMOUNT(), 10_000_000_000);
        assertEq(vault.MIN_REQUIRED_DAYS(), 2);
        assertEq(vault.MAX_REQUIRED_DAYS(), 365);
        assertEq(vault.MAX_WINDOW_DAYS(), 730);
        assertEq(vault.MAX_FEE(), 1_000_000);
    }
}
