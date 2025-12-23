Crucial things to be aware of (smart contract mindset)
3.1 You can’t “patch prod quickly”

Backend: ship fix, redeploy.
Smart contract: once deployed, code is effectively permanent.

So:
✅ write tests first
✅ keep MVP small
✅ avoid cleverness

3.2 Every write costs gas

writing storage is expensive

loops can become very expensive or impossible

So:
✅ prefer mappings over arrays
✅ avoid iterating through all deals on-chain
✅ use events for indexing (off-chain)

3.3 Time is approximate

block.timestamp is okay for deadlines, but:

miners/validators can slightly manipulate it (small range)

So:
✅ use timestamps for windows/deadlines (fine)
❌ don’t use it for critical randomness

3.4 External calls are dangerous (reentrancy)

When a contract sends ETH to someone, that someone might be a contract and can call back.

So we must:

update state BEFORE sending ETH

or use a guard (ReentrancyGuard)

This is a must-have for escrow.

3.5 Access control matters

We must ensure only the correct party can call each action.

Example:

only buyer can confirm delivery

only seller can claim

only buyer can challenge

finalize can be called by anyone but must follow time rules

3.6 Think in invariants

In backend, you rely on DB constraints + app logic.
In smart contracts, you want rules like:

Funds move only once

Each deal ends in exactly one final state: Released or Refunded

You can never pay out twice

Status transitions are valid and one-way