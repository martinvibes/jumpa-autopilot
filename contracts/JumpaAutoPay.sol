// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title JumpaAutoPay
/// @notice The owner's approved payees. The Autopilot agent is only allowed to call `pay`, which
///         forwards the value to an active payee and never more than that payee's max per payment.
contract JumpaAutoPay {
    struct Payee {
        address wallet;
        uint256 maxPerPayment;
        bool active;
    }

    address public immutable owner;
    uint256 public payeeCount;
    mapping(uint256 => Payee) public payees;

    event PayeeAdded(uint256 indexed id, address indexed wallet, uint256 maxPerPayment);
    event PayeeUpdated(uint256 indexed id, uint256 maxPerPayment, bool active);
    event Paid(uint256 indexed id, address indexed wallet, address indexed from, uint256 amount);

    error NotOwner();
    error ZeroAddress();
    error UnknownPayee();
    error PayeeInactive();
    error NothingToPay();
    error OverPayeeLimit();
    error TransferFailed();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /// @dev Ids start at 1, so an unset id never matches a payee.
    function addPayee(address wallet, uint256 maxPerPayment) external onlyOwner returns (uint256 id) {
        if (wallet == address(0)) revert ZeroAddress();
        id = ++payeeCount;
        payees[id] = Payee(wallet, maxPerPayment, true);
        emit PayeeAdded(id, wallet, maxPerPayment);
    }

    function setPayee(uint256 id, uint256 maxPerPayment, bool active) external onlyOwner {
        Payee storage payee = payees[id];
        if (payee.wallet == address(0)) revert UnknownPayee();
        payee.maxPerPayment = maxPerPayment;
        payee.active = active;
        emit PayeeUpdated(id, maxPerPayment, active);
    }

    function pay(uint256 id) external payable {
        if (msg.value == 0) revert NothingToPay();
        Payee memory payee = payees[id];
        if (payee.wallet == address(0)) revert UnknownPayee();
        if (!payee.active) revert PayeeInactive();
        if (msg.value > payee.maxPerPayment) revert OverPayeeLimit();
        emit Paid(id, payee.wallet, msg.sender, msg.value);
        (bool ok, ) = payee.wallet.call{value: msg.value}("");
        if (!ok) revert TransferFailed();
    }
}
