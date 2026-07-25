// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { Script, console } from "forge-std/Script.sol";
import { ArcVault } from "../src/ArcVault.sol";

/// @title DeployArcVault.s.sol
/// @notice Versioned, reproducible Foundry deployment script for ArcVault on Arc Testnet.
/// @dev Reads all configuration from environment variables. NEVER hardcodes secrets.
///      Verifies chain ID before broadcast. Validates constructor arguments.
///
/// Required environment variables (set in .env, never committed):
///   ARC_TESTNET_RPC_URL     — official Arc Testnet RPC (https://rpc.testnet.arc.network)
///   ARC_TESTNET_CHAIN_ID    — 5042002
///   ARC_TESTNET_USDC_ADDRESS— 0x3600000000000000000000000000000000000000
///   DEPLOYER_PRIVATE_KEY    — funded testnet deployment wallet private key
///   OWNER_ADDRESS           — contract admin address (must be distinct from guardian/treasury)
///   GUARDIAN_ADDRESS        — pause-only role address
///   TREASURY_ADDRESS        — fee withdrawal role address
///   PLATFORM_FEE_USDC       — initial creation fee in USDC base units (6 decimals)
///
/// Usage:
///   source .env
///   forge script script/DeployArcVault.s.sol:DeployArcVault \
///     --rpc-url $ARC_TESTNET_RPC_URL \
///     --private-key $DEPLOYER_PRIVATE_KEY \
///     --broadcast \
///     --verify \
///     --verifier blockscout \
///     --verifier-url https://testnet.arcscan.app/api/
contract DeployArcVault is Script {
    // Official Arc Testnet configuration (from docs.arc.network, verified 2026-07-21).
    uint256 internal constant EXPECTED_CHAIN_ID = 5042002;
    address internal constant EXPECTED_USDC = 0x3600000000000000000000000000000000000000;

    function run() external returns (ArcVault vault) {
        // Read configuration from environment.
        uint256 rpcChainId = block.chainid;
        address usdcAddress = vm.envAddress("ARC_TESTNET_USDC_ADDRESS");
        address ownerAddress = vm.envAddress("OWNER_ADDRESS");
        address guardianAddress = vm.envAddress("GUARDIAN_ADDRESS");
        address treasuryAddress = vm.envAddress("TREASURY_ADDRESS");
        uint256 platformFee = vm.envUint("PLATFORM_FEE_USDC");

        // ---- Safety gates ----

        // 1. Verify chain ID — refuse to deploy to any other network.
        if (rpcChainId != EXPECTED_CHAIN_ID) {
            revert(
                string(
                    abi.encodePacked(
                        "WRONG CHAIN: expected ",
                        _toString(EXPECTED_CHAIN_ID),
                        " got ",
                        _toString(rpcChainId)
                    )
                )
            );
        }

        // 2. Verify USDC address matches official Arc Testnet USDC.
        if (usdcAddress != EXPECTED_USDC) {
            revert("USDC address mismatch: not the official Arc Testnet USDC");
        }

        // 3. Validate constructor arguments (zero addresses).
        if (
            ownerAddress == address(0) || guardianAddress == address(0)
                || treasuryAddress == address(0)
        ) {
            revert("Zero address in constructor arguments");
        }

        // 4. Verify roles are distinct (contract enforces this, but check early).
        if (
            ownerAddress == guardianAddress || ownerAddress == treasuryAddress
                || guardianAddress == treasuryAddress
        ) {
            revert("Constructor roles must be distinct");
        }

        // 5. Verify fee within immutable cap (MAX_FEE = 1_000_000 = 1 USDC).
        if (platformFee > 1_000_000) {
            revert("Platform fee exceeds MAX_FEE (1 USDC)");
        }

        // Log the configuration (no secrets) for deployment evidence.
        // forgefmt: disable-next-line
        console.log("=== ArcVault Deployment Configuration ===");
        console.log("Chain ID:        ", rpcChainId);
        console.log("USDC address:    ", usdcAddress);
        console.log("Owner:           ", ownerAddress);
        console.log("Guardian:        ", guardianAddress);
        console.log("Treasury:        ", treasuryAddress);
        console.log("Platform fee:    ", platformFee);
        console.log("Deployer:        ", msg.sender);

        // Deploy.
        vm.startBroadcast();
        vault = new ArcVault(
            usdcAddress, ownerAddress, guardianAddress, treasuryAddress, platformFee
        );
        vm.stopBroadcast();

        // Log deployed address.
        console.log("=== Deployment Result ===");
        console.log("ArcVault address:", address(vault));
    }

    function _toString(uint256 value) internal pure returns (string memory) {
        if (value == 0) return "0";
        uint256 temp = value;
        uint256 digits;
        while (temp != 0) {
            digits++;
            temp /= 10;
        }
        bytes memory buffer = new bytes(digits);
        while (value != 0) {
            digits -= 1;
            buffer[digits] = bytes1(uint8(48 + uint256(value % 10)));
            value /= 10;
        }
        return string(buffer);
    }
}
