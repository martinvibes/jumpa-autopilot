// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title JumpaSavingsVault
/// @notice Holds one owner's savings. The Autopilot agent is only allowed to call `deposit`;
///         `withdraw` stays with the owner, and the chain's spending rules enforce that split.
contract JumpaSavingsVault {
    address public immutable owner;
    uint256 public totalSaved;

    event Saved(address indexed from, uint256 amount, uint256 total);
    event Withdrawn(address indexed to, uint256 amount, uint256 total);

    error NotOwner();
    error NothingToSave();
    error InsufficientSavings();

    constructor() {
        owner = msg.sender;
    }

    function deposit() external payable {
        if (msg.value == 0) revert NothingToSave();
        totalSaved += msg.value;
        emit Saved(msg.sender, msg.value, totalSaved);
    }

    function withdraw(uint256 amount) external {
        if (msg.sender != owner) revert NotOwner();
        if (amount > totalSaved) revert InsufficientSavings();
        totalSaved -= amount;
        emit Withdrawn(owner, amount, totalSaved);
        (bool ok, ) = owner.call{value: amount}("");
        require(ok, "transfer failed");
    }
}
