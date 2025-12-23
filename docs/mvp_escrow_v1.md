MVP v1 Design — Escrow with Claim + Challenge Window (Practical & Fair)
The idea (client-friendly)

Buyer deposits funds into escrow.

If buyer confirms delivery → seller gets paid.

If buyer disappears after deadline:

seller can “claim”

buyer gets a short “challenge window” to object

if no challenge → seller gets paid automatically

If buyer challenges → funds are frozen (dispute state).
(In v1, we’ll stop here. In v2 we add an arbiter to resolve.)

This gives us a real product path: MVP without human operations, later add dispute resolution.

1) Roles

Buyer: creates deal + deposits funds

Seller: delivers off-chain + can claim after deadline

(v2) Arbiter: resolves disputes

2) Deal states (a clean state machine)

We’ll use an enum like:

Created — deal exists, not funded yet

Funded — buyer deposited ETH

Released — paid to seller (final)

Refunded — refunded to buyer (final)

Claimed — seller claimed after deadline, waiting for buyer challenge

Disputed — buyer challenged seller claim (frozen; v2 resolves)

Why this is good:

easy to reason about

easy to test

prevents invalid actions

3) Time rules

Each deal has:

deadline (when work should be delivered)

challengeWindow (e.g., 2 days after seller claims)

Rules:

before deadline: buyer can release or cancel (depending on funding)

after deadline: seller can claim

after claim: buyer can challenge until claimTime + challengeWindow

after challenge window expires without challenge: anyone can finalize payout to seller

4) Contract functions (API surface)
Deal creation & funding

createDeal(address seller, uint64 deadline) returns (dealId)

deposit(uint256 dealId) payable

Normal success path

confirmDelivery(uint256 dealId) → release to seller

Cancellation/refund path

cancelBeforeFunded(uint256 dealId) (optional convenience)

refundAfterDeadline(uint256 dealId) (optional rule; we can keep refund only via cancel before funded, or allow refund after a long timeout—let’s keep v1 minimal)

Seller protection (anti-ghosting)

sellerClaim(uint256 dealId) → moves to Claimed and starts timer

Buyer protection

challengeClaim(uint256 dealId) → moves to Disputed

Finalization (auto payout)

finalizeClaim(uint256 dealId) → after challenge window, pays seller

5) Money rules (very important)

ETH is held by the contract when funded.

Funds can move only via state transitions.

Use Checks-Effects-Interactions + ReentrancyGuard to prevent reentrancy.

6) Events (for product UI + audit trail)

We emit events for every important action:

DealCreated(dealId, buyer, seller, deadline)

Deposited(dealId, amount)

DeliveryConfirmed(dealId)

SellerClaimed(dealId, claimTime)

ClaimChallenged(dealId)

FinalizedToSeller(dealId, amount)

Refunded(dealId, amount)

This makes it usable in a real app.

7) What MVP v1 will NOT solve (by design)

In Disputed state, the contract will freeze funds.
No one can steal.

Then in v2 we add:

arbiter can decide refund / pay / split

This matches real products: start safe, then add resolution.