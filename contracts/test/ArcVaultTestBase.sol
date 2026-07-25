// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { Test } from "forge-std/Test.sol";
import { ArcVault } from "../src/ArcVault.sol";
import { MockUSDC } from "./mocks/MockUSDC.sol";
import { ArcVaultTypes } from "../src/libraries/ArcVaultTypes.sol";
import { ArcVaultErrors } from "../src/libraries/ArcVaultErrors.sol";

/// @title ArcVaultTestBase
/// @notice Shared fixtures: deterministic actors, a freshly deployed MockUSDC + ArcVault,
///         and helpers for the most common create/deposit/approve flows. All test files
///         inherit from this so setup is consistent and readable.
contract ArcVaultTestBase is Test {
    MockUSDC internal usdc;
    ArcVault internal vault;

    // Deterministic actors.
    address internal owner = makeAddr("owner");
    address internal guardian = makeAddr("guardian");
    address internal treasury = makeAddr("treasury");
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    // Sensible defaults used across suites.
    uint256 internal constant DEFAULT_FEE = 25_000; // 0.025 USDC
    uint256 internal constant DEFAULT_DAILY = 1_000_000; // 1 USDC
    uint32 internal constant DEFAULT_REQUIRED = 3;
    uint32 internal constant DEFAULT_WINDOW = 10;

    // Day anchor chosen so warp arithmetic stays within uint64 and is human-readable.
    uint64 internal constant DAY0 = 1000 days;

    function setUp() public virtual {
        usdc = new MockUSDC();
        vault = new ArcVault(address(usdc), owner, guardian, treasury, DEFAULT_FEE);

        // Start at a clean day boundary to make day math explicit in tests.
        vm.warp(DAY0);
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    /// @dev Mints `amount` USDC to `to` and approves the vault for `amount`.
    function _fund(address to, uint256 amount) internal {
        usdc.mint(to, amount);
        vm.prank(to);
        usdc.approve(address(vault), amount);
    }

    /// @dev Funds `user` for a challenge and creates one with default parameters,
    ///      returning the new challenge id. Caller is pranked to `user`.
    function _createFor(address user) internal returns (uint256 challengeId) {
        uint256 total = DEFAULT_DAILY + DEFAULT_FEE;
        _fund(user, total);
        vm.prank(user);
        challengeId =
            vault.createChallenge(DEFAULT_DAILY, DEFAULT_REQUIRED, DEFAULT_WINDOW, DEFAULT_FEE);
    }

    /// @dev Funds `user` for a challenge with custom terms and returns the id.
    function _createFor(address user, uint256 daily, uint32 required, uint32 window)
        internal
        returns (uint256 challengeId)
    {
        uint256 total = daily + DEFAULT_FEE;
        _fund(user, total);
        vm.prank(user);
        challengeId = vault.createChallenge(daily, required, window, DEFAULT_FEE);
    }

    /// @dev Warp forward exactly `n` days (to the same time-of-day within the day).
    function _warpDays(uint256 n) internal {
        vm.warp(block.timestamp + n * 1 days);
    }

    /// @dev Deposit `daily` USDC for `user` on their challenge, with fresh funds+approval.
    function _depositAs(address user, uint256 challengeId, uint256 daily) internal {
        _fund(user, daily);
        vm.prank(user);
        vault.depositForToday(challengeId);
    }

    /// @dev Expect a revert with the named error from ArcVaultErrors.
    function _expect(string memory errName) internal {
        vm.expectRevert(abi.encodeWithSelector(_selector(errName)));
    }

    /// @dev Build a 4-byte selector from a bare error name (no args). Used because the
    ///      custom errors live in a library and have no runtime type here.
    function _selector(string memory errName) internal pure returns (bytes4) {
        return bytes4(keccak256(abi.encodePacked(errName, "()")));
    }
}
