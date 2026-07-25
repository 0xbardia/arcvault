// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ERC20 } from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title MockUSDC
/// @notice Test-only stand-in for the official USDC token. Uses 6 decimals exactly as
///         the production token assumption requires. NOT imported by production code and
///         never deployed: the mint entry point is intentionally permissionless to keep
///         test harnesses simple.
contract MockUSDC is ERC20 {
    uint8 private constant DECIMALS = 6;

    constructor() ERC20("Mock USDC", "mUSDC") { }

    function decimals() public pure override returns (uint8) {
        return DECIMALS;
    }

    /// @dev Mints `amount` of test USDC to `to`. Test-only; no production behavior.
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}
