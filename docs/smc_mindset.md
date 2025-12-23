# Crucial things to be aware of (Smart Contract Mindset)

## 3.1 You can’t “patch prod quickly”
*   **Backend**: ship fix, redeploy.
*   **Smart contract**: once deployed, code is effectively permanent.
*   **So**:
    *   ✅ Write tests first
    *   ✅ Keep MVP small
    *   ✅ Avoid cleverness

## 3.2 Every write costs gas
*   Writing storage is expensive.
*   Loops can become very expensive or impossible.
*   **So**:
    *   ✅ Prefer mappings over arrays
    *   ✅ Avoid iterating through all deals on-chain
    *   ✅ Use events for indexing (off-chain)

## 3.3 Time is approximate
*   `block.timestamp` is okay for deadlines, but miners/validators can slightly manipulate it (small range).
*   **So**:
    *   ✅ Use timestamps for windows/deadlines (fine)
    *   ❌ Don’t use it for critical randomness

## 3.4 External calls are dangerous (Reentrancy)
*   When a contract sends ETH to someone, that someone might be a contract and can call back.
*   **So we must**:
    *   Update state **BEFORE** sending ETH.
    *   Or use a guard (`ReentrancyGuard`).
*   **This is a must-have for escrow.**

## 3.5 Access control matters
We must ensure **only** the correct party can call each action.
*   **Example**:
    *   Only **buyer** can confirm delivery.
    *   Only **seller** can claim.
    *   Only **buyer** can challenge.
    *   `finalize` can be called by **anyone** but must follow time rules.

## 3.6 Think in invariants
In backend, you rely on DB constraints + app logic. In smart contracts, you want rules like:
*   Funds move **only once**.
*   Each deal ends in exactly one final state: `Released` or `Refunded`.
*   You can never pay out twice.
*   Status transitions are valid and one-way.