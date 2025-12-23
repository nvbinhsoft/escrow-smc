// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract Escrow is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum Status { Created, Funded, Released, Refunded, Claimed, Disputed }
    enum Decision { RefundBuyer, PaySeller, Split }

    struct Deal {
        address buyer;
        address seller;
        address arbiter;
        address token;           // address(0)=ETH, otherwise ERC-20 token
        uint256 amount;          // locked amount (ETH or token units)
        uint256 expectedAmount;  // agreed price
        uint64 deadline;
        uint64 claimTime;
        Status status;
    }

    uint256 public nextDealId;
    uint64 public constant CHALLENGE_WINDOW = 2 days;

    mapping(uint256 => Deal) public deals;

    event DealCreated(
        uint256 indexed dealId,
        address indexed buyer,
        address indexed seller,
        address arbiter,
        address token,
        uint64 deadline,
        uint256 expectedAmount
    );
    event Deposited(uint256 indexed dealId, uint256 amount);
    event DeliveryConfirmed(uint256 indexed dealId);
    event SellerClaimed(uint256 indexed dealId, uint64 claimTime);
    event ClaimChallenged(uint256 indexed dealId);
    event FinalizedToSeller(uint256 indexed dealId, uint256 amount);
    event DisputeResolved(uint256 indexed dealId, uint256 buyerAmount, uint256 sellerAmount);

    function createDeal(
        address seller,
        address arbiter,
        address token,        // address(0)=ETH, token address for ERC-20
        uint64 deadline,
        uint256 expectedAmount
    ) external returns (uint256 dealId) {
        require(seller != address(0), "Seller=0");
        require(arbiter != address(0), "Arbiter=0");
        require(deadline > block.timestamp, "Deadline must be future");
        require(expectedAmount > 0, "Amount=0");

        dealId = nextDealId++;
        deals[dealId] = Deal({
            buyer: msg.sender,
            seller: seller,
            arbiter: arbiter,
            token: token,
            amount: 0,
            expectedAmount: expectedAmount,
            deadline: deadline,
            claimTime: 0,
            status: Status.Created
        });

        emit DealCreated(dealId, msg.sender, seller, arbiter, token, deadline, expectedAmount);
    }

    // ------------------------
    // Funding
    // ------------------------

    function deposit(uint256 dealId) external payable nonReentrant {
        Deal storage d = deals[dealId];

        require(d.buyer != address(0), "Deal not found");
        require(d.token == address(0), "Not ETH deal");
        require(msg.sender == d.buyer, "Only buyer");
        require(d.status == Status.Created, "Bad status");
        require(msg.value == d.expectedAmount, "Wrong amount");

        d.amount = msg.value;
        d.status = Status.Funded;

        emit Deposited(dealId, msg.value);
    }

    function depositToken(uint256 dealId) external nonReentrant {
        Deal storage d = deals[dealId];

        require(d.buyer != address(0), "Deal not found");
        require(d.token != address(0), "Not token deal");
        require(msg.sender == d.buyer, "Only buyer");
        require(d.status == Status.Created, "Bad status");

        uint256 amount = d.expectedAmount;

        IERC20(d.token).safeTransferFrom(d.buyer, address(this), amount);

        d.amount = amount;
        d.status = Status.Funded;

        emit Deposited(dealId, amount);
    }

    // ------------------------
    // Happy path
    // ------------------------

    function confirmDelivery(uint256 dealId) external nonReentrant {
        Deal storage d = deals[dealId];

        require(d.buyer != address(0), "Deal not found");
        require(msg.sender == d.buyer, "Only buyer");
        require(d.status == Status.Funded, "Bad status");

        emit DeliveryConfirmed(dealId);
        _finalizeToSeller(d, dealId);
    }

    // ------------------------
    // Claim / Challenge flow
    // ------------------------

    function sellerClaim(uint256 dealId) external {
        Deal storage d = deals[dealId];

        require(d.buyer != address(0), "Deal not found");
        require(msg.sender == d.seller, "Only seller");
        require(d.status == Status.Funded, "Bad status");
        require(block.timestamp >= d.deadline, "Too early to claim");

        d.status = Status.Claimed;
        d.claimTime = uint64(block.timestamp);

        emit SellerClaimed(dealId, d.claimTime);
    }

    function challengeClaim(uint256 dealId) external {
        Deal storage d = deals[dealId];

        require(d.buyer != address(0), "Deal not found");
        require(msg.sender == d.buyer, "Only buyer");
        require(d.status == Status.Claimed, "Bad status");

        uint64 end = d.claimTime + CHALLENGE_WINDOW;
        require(block.timestamp <= end, "Challenge window passed");

        d.status = Status.Disputed;

        emit ClaimChallenged(dealId);
    }

    function finalizeClaim(uint256 dealId) external nonReentrant {
        Deal storage d = deals[dealId];

        require(d.buyer != address(0), "Deal not found");
        require(d.status == Status.Claimed, "Bad status");

        uint64 end = d.claimTime + CHALLENGE_WINDOW;
        require(block.timestamp > end, "Challenge window not over");

        _finalizeToSeller(d, dealId);
    }

    // ------------------------
    // Dispute resolution (arbiter)
    // ------------------------

    function resolveDispute(
        uint256 dealId,
        Decision decision,
        uint256 buyerAmount // used only for Split; ignored otherwise
    ) external nonReentrant {
        Deal storage d = deals[dealId];

        require(d.buyer != address(0), "Deal not found");
        require(d.status == Status.Disputed, "Bad status");
        require(msg.sender == d.arbiter, "Only arbiter");

        uint256 amount = d.amount;
        require(amount > 0, "No funds");

        uint256 toBuyer;
        uint256 toSeller;

        if (decision == Decision.RefundBuyer) {
            toBuyer = amount;
            toSeller = 0;
            d.status = Status.Refunded;
        } else if (decision == Decision.PaySeller) {
            toBuyer = 0;
            toSeller = amount;
            d.status = Status.Released;
        } else {
            require(buyerAmount <= amount, "Invalid split");
            toBuyer = buyerAmount;
            toSeller = amount - buyerAmount;
            d.status = (toSeller > 0) ? Status.Released : Status.Refunded;
        }

        // Effects
        d.amount = 0;

        // Interactions (ETH or token)
        _pay(d.token, d.buyer, toBuyer);
        _pay(d.token, d.seller, toSeller);

        emit DisputeResolved(dealId, toBuyer, toSeller);
    }

    // ------------------------
    // Internals
    // ------------------------

    function _finalizeToSeller(Deal storage d, uint256 dealId) internal {
        uint256 amount = d.amount;
        require(amount > 0, "No funds");

        d.status = Status.Released;
        d.amount = 0;

        _pay(d.token, d.seller, amount);

        emit FinalizedToSeller(dealId, amount);
    }

    function _pay(address token, address to, uint256 amount) internal {
        if (amount == 0) return;

        if (token == address(0)) {
            (bool ok, ) = to.call{value: amount}("");
            require(ok, "ETH transfer failed");
        } else {
            IERC20(token).safeTransfer(to, amount);
        }
    }
}
