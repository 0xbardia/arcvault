// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { Test } from "forge-std/Test.sol";
import { ArcVault } from "../../src/ArcVault.sol";
import { ArcVaultTypes } from "../../src/libraries/ArcVaultTypes.sol";
import { MockUSDC } from "../mocks/MockUSDC.sol";

/// @title ArcVaultInvariants.t.sol
/// @notice Lightweight invariant tests for the highest-value accounting properties.
///         The Handler exercises a bounded set of legal actions; the invariant
///         assertions verify aggregate accounting stays consistent after every call.
///
///         Settings (foundry.toml [invariant]): runs = 128, depth = 32, fail_on_revert = false.
contract ArcVaultInvariantsTest is Test {
    MockUSDC internal usdc;
    ArcVault internal vault;
    Handler internal handler;

    address internal owner = makeAddr("owner");
    address internal guardian = makeAddr("guardian");
    address internal treasury = makeAddr("treasury");
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    uint256 internal constant FEE = 25_000;
    uint256 internal constant DAILY = 1_000_000;

    function setUp() public {
        usdc = new MockUSDC();
        vault = new ArcVault(address(usdc), owner, guardian, treasury, FEE);
        handler = new Handler(vault, usdc, alice, bob, FEE, DAILY);

        // Give the handler plenty of test tokens to fund both users.
        usdc.mint(address(handler), 1_000_000 * 1e6);

        targetContract(address(handler));
    }

    // ---- Invariant 1: Contract balance >= totalUserPrincipal + accruedFees (solvency) ----

    function invariant_ContractAlwaysSolvent() public view {
        (uint256 bal, uint256 principal, uint256 fees) = vault.contractAccounting();
        assertGe(bal, principal + fees, "INSOLVENT: balance < principal + fees");
    }

    // ---- Invariant 2: totalUserPrincipal matches handler model sum ----

    function invariant_TotalPrincipalMatchesModel() public view {
        uint256 modelSum = handler.alicePrincipal() + handler.bobPrincipal();
        assertEq(modelSum, vault.totalUserPrincipal(), "PRINCIPAL MISMATCH");
    }

    // ---- Invariant 3: No closed challenge is referenced as active ----

    function invariant_NoClosedChallengeReferencedAsActive() public view {
        uint256 aliceActive = vault.activeChallengeOf(alice);
        uint256 bobActive = vault.activeChallengeOf(bob);
        if (aliceActive != 0) {
            ArcVaultTypes.ChallengeStatus s = vault.getChallenge(aliceActive).status;
            assertLt(
                uint256(s), uint256(ArcVaultTypes.ChallengeStatus.Closed), "ALICE CLOSED BUT ACTIVE"
            );
        }
        if (bobActive != 0) {
            ArcVaultTypes.ChallengeStatus s = vault.getChallenge(bobActive).status;
            assertLt(
                uint256(s), uint256(ArcVaultTypes.ChallengeStatus.Closed), "BOB CLOSED BUT ACTIVE"
            );
        }
    }

    // ---- Invariant 4: Fees tracked match contract accrued fees ----

    function invariant_FeesIsolatedFromPrincipal() public view {
        assertEq(vault.accruedFees(), handler.accruedFeesTracked(), "FEE TRACKING DRIFT");
    }

    // ---- Invariant 5: Treasury balance matches fees withdrawn by handler ----

    function invariant_TreasuryBalanceMatchesWithdrawnFees() public view {
        assertEq(usdc.balanceOf(treasury), handler.treasuryFeesReceived(), "TREASURY DRIFT");
    }

    // ---- Invariant 6: Contract never holds less principal than the sum of entitlements ----

    function invariant_BalanceCoversAllPrincipal() public view {
        (uint256 bal, uint256 principal,) = vault.contractAccounting();
        assertGe(bal, principal, "BALANCE BELOW PRINCIPAL");
    }
}

/// @title Handler
/// @notice Bounded actor for invariant testing. Each action reverts internally on
///         any precondition failure (via a low-level try/catch) so the fuzzer can
///         explore valid sequences without aborting on guard reverts. The handler
///         models the expected accounting state and syncs from the contract on
///         success.
contract Handler is Test {
    ArcVault public immutable vault;
    MockUSDC public immutable usdc;
    address public immutable alice;
    address public immutable bob;
    address public immutable treasury;
    uint256 public immutable fee;
    uint256 public immutable daily;

    // Model of expected state.
    uint256 public alicePrincipal;
    uint256 public bobPrincipal;
    uint256 public accruedFeesTracked;
    uint256 public treasuryFeesReceived;
    mapping(address => uint256) public activeChallenge;

    constructor(
        ArcVault _vault,
        MockUSDC _usdc,
        address _alice,
        address _bob,
        uint256 _fee,
        uint256 _daily
    ) {
        vault = _vault;
        usdc = _usdc;
        alice = _alice;
        bob = _bob;
        treasury = vault.treasury();
        fee = _fee;
        daily = _daily;
    }

    // ---- Actions ----

    function createChallengeAsAlice() external {
        if (activeChallenge[alice] != 0) return;
        _fund(alice, daily + fee);
        vm.prank(alice);
        try vault.createChallenge(daily, 3, 10, fee) returns (uint256 id) {
            activeChallenge[alice] = id;
            alicePrincipal += daily;
            accruedFeesTracked += fee;
        } catch {
            // ignore — preconditions not met
        }
    }

    function createChallengeAsBob() external {
        if (activeChallenge[bob] != 0) return;
        _fund(bob, daily + fee);
        vm.prank(bob);
        try vault.createChallenge(daily, 3, 10, fee) returns (uint256 id) {
            activeChallenge[bob] = id;
            bobPrincipal += daily;
            accruedFeesTracked += fee;
        } catch {
            // ignore
        }
    }

    function depositAsAlice() external {
        uint256 id = activeChallenge[alice];
        if (id == 0) return;
        // Advance one day to satisfy the day-check.
        vm.warp(block.timestamp + 1 days);
        _fund(alice, daily);
        vm.prank(alice);
        try vault.depositForToday(id) {
            // Sync the model from the contract (authoritative). Principal is correct
            // in both Active and Completed states; withdrawal is what zeroes it.
            ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
            alicePrincipal = c.principal;
        } catch {
            // Deposit failed (expired/completed/closed); clear active pointer if terminal.
            ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
            if (c.status == ArcVaultTypes.ChallengeStatus.Closed) {
                activeChallenge[alice] = 0;
            }
        }
    }

    function depositAsBob() external {
        uint256 id = activeChallenge[bob];
        if (id == 0) return;
        vm.warp(block.timestamp + 1 days);
        _fund(bob, daily);
        vm.prank(bob);
        try vault.depositForToday(id) {
            ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
            bobPrincipal = c.principal;
        } catch {
            ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
            if (c.status == ArcVaultTypes.ChallengeStatus.Closed) {
                activeChallenge[bob] = 0;
            }
        }
    }

    function withdrawAsAlice() external {
        uint256 id = activeChallenge[alice];
        if (id == 0) return;
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        if (c.principal == 0) {
            activeChallenge[alice] = 0;
            return;
        }
        vm.prank(alice);
        try vault.withdrawAll(id) {
            alicePrincipal = 0;
            activeChallenge[alice] = 0;
        } catch {
            // ignore
        }
    }

    function withdrawAsBob() external {
        uint256 id = activeChallenge[bob];
        if (id == 0) return;
        ArcVaultTypes.Challenge memory c = vault.getChallenge(id);
        if (c.principal == 0) {
            activeChallenge[bob] = 0;
            return;
        }
        vm.prank(bob);
        try vault.withdrawAll(id) {
            bobPrincipal = 0;
            activeChallenge[bob] = 0;
        } catch {
            // ignore
        }
    }

    function withdrawFeesAsTreasury() external {
        uint256 amount = vault.accruedFees();
        if (amount == 0) return;
        vm.prank(treasury);
        try vault.withdrawPlatformFees(amount) {
            accruedFeesTracked -= amount;
            treasuryFeesReceived += amount;
        } catch {
            // ignore
        }
    }

    function _fund(address to, uint256 amount) internal {
        usdc.transfer(to, amount);
        vm.prank(to);
        usdc.approve(address(vault), amount);
    }
}
