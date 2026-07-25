// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ToolchainCheck } from "../src/ToolchainCheck.sol";

contract ToolchainCheckTest {
    function testOpenZeppelinDependencyResolves() external {
        ToolchainCheck check = new ToolchainCheck();
        assert(check.maximum(1, 2) == 2);
    }
}
