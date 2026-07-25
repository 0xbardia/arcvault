// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { Math } from "@openzeppelin/contracts/utils/math/Math.sol";

/// @notice Non-production compile check. Replace when Phase 4 contract work begins.
contract ToolchainCheck {
    function maximum(uint256 left, uint256 right) external pure returns (uint256) {
        return Math.max(left, right);
    }
}
