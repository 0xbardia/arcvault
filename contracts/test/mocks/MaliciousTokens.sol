// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import { ERC20 } from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title MaliciousTokens
/// @notice Focused security-test mocks: tokens that deviate from standard ERC-20 behavior.
///         None of these are imported by production code. They exist ONLY to prove that
///         ArcVault safely rejects or withstands nonconforming token behavior.

// ---------------------------------------------------------------------------
// ReentrantERC20 — calls back into a target during transferFrom/transfer.
// Used to prove nonReentrant + CEI ordering holds against reentrancy.
// ---------------------------------------------------------------------------
contract ReentrantERC20 is ERC20 {
    uint8 private constant DECIMALS = 6;
    address public target;
    bytes public reenterCalldata;

    constructor() ERC20("Reentrant Token", "REENT") { }

    function decimals() public pure override returns (uint8) {
        return DECIMALS;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    /// @dev Arm the callback: the next transferFrom/transfer will call `target` with
    ///      `data` before returning.
    function arm(address target_, bytes calldata data_) external {
        target = target_;
        reenterCalldata = data_;
    }

    function disarm() external {
        target = address(0);
        reenterCalldata = "";
    }

    function transferFrom(address from, address to, uint256 amount) public override returns (bool) {
        _doReenter();
        return super.transferFrom(from, to, amount);
    }

    function transfer(address to, uint256 amount) public override returns (bool) {
        _doReenter();
        return super.transfer(to, amount);
    }

    function _doReenter() internal {
        if (target != address(0) && reenterCalldata.length > 0) {
            // Low-level call; swallow the result. nonReentrant will revert the
            // reentrant call; the outer transfer then proceeds normally. If the
            // contract is NOT protected, the reentrant call succeeds and we can
            // observe the damage.
            (bool ok,) = target.call(reenterCalldata);
            ok; // silence unused-var warning
        }
    }
}

// ---------------------------------------------------------------------------
// FeeOnTransferERC20 — transfers `amount - fee` instead of `amount`.
// Used to prove ArcVault's balance-delta check rejects the deficit.
// ---------------------------------------------------------------------------
contract FeeOnTransferERC20 is ERC20 {
    uint8 private constant DECIMALS = 6;
    uint256 public feeBps; // fee in basis points (e.g., 100 = 1%)

    constructor() ERC20("Fee Token", "FOT") { }

    function decimals() public pure override returns (uint8) {
        return DECIMALS;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function setFeeBps(uint256 bps) external {
        feeBps = bps;
    }

    /// @dev OZ 5.x _transfer is non-virtual, so we override the public transfer and
    ///      transferFrom to skim a fee before delegating to the internal OZ _transfer.
    function transfer(address to, uint256 amount) public override returns (bool) {
        uint256 fee = amount * feeBps / 10_000;
        uint256 send = amount - fee;
        super.transfer(to, send);
        if (fee > 0) {
            // Burn the fee from sender so the total moved is strictly less than requested.
            _burn(msg.sender, fee);
        }
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) public override returns (bool) {
        uint256 fee = amount * feeBps / 10_000;
        uint256 send = amount - fee;
        super.transferFrom(from, to, send);
        if (fee > 0) {
            _burn(from, fee);
        }
        return true;
    }
}

// ---------------------------------------------------------------------------
// RevertingERC20 — reverts on transferFrom/transfer when armed.
// Used to prove ArcVault propagates the revert (no partial state).
// ---------------------------------------------------------------------------
contract RevertingERC20 is ERC20 {
    uint8 private constant DECIMALS = 6;
    bool public revertOnTransfer;

    constructor() ERC20("Reverting Token", "RVRT") { }

    function decimals() public pure override returns (uint8) {
        return DECIMALS;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function setRevertOnTransfer(bool v) external {
        revertOnTransfer = v;
    }

    function transferFrom(address from, address to, uint256 amount) public override returns (bool) {
        if (revertOnTransfer) revert("RevertingERC20: transfer reverted");
        return super.transferFrom(from, to, amount);
    }

    function transfer(address to, uint256 amount) public override returns (bool) {
        if (revertOnTransfer) revert("RevertingERC20: transfer reverted");
        return super.transfer(to, amount);
    }
}
