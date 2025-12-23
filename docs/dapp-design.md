# DApp Design: Escrow Product (End-to-End)

## 🎯 Product goal (one sentence)
> **Allow two parties to exchange value safely without trusting each other, using automated escrow rules enforced by smart contracts.**

---

## 1️⃣ Key roles (from user’s perspective)
*   **Buyer**: creates deal, deposits funds, confirms or challenges.
*   **Seller**: waits for funding, delivers work, claims if needed.
*   **Platform (us)**: provides UI, optional arbitration, support.

**Users never need to understand**:
*   Smart contracts
*   Gas mechanics
*   Solidity

**They just**:
> “Create deal → lock money → confirm or dispute”

---

## 2️⃣ Core screens (minimal but realistic)

### Screen 1 — Landing Page
*   **Purpose**: Explain value, not blockchain.
*   **Content**:
    *   “Trustless Escrow for Freelance & B2B Payments”
    *   “No platform custody”
    *   “Automatic release or dispute protection”
    *   [Connect Wallet] button
*   **👉 Action**:
    *   User clicks Connect Wallet -> MetaMask pops up.
    *   We now know user address.
    *   *Technical note: This does not cost gas. It’s just identity.*

### Screen 2 — Create Deal (Buyer)
*   **Fields**:
    *   Seller address (or ENS/email mapped later)
    *   Amount (e.g. 1000 USDC)
    *   Deadline (date picker)
    *   Challenge window (hidden / default)
    *   Optional memo (off-chain)
*   **CTA**: Create Deal
*   **What user sees**:
    *   “You are creating an escrow”
    *   “Funds will be locked until conditions are met”
*   **What happens technically**:
    *   DApp prepares transaction: `escrow.createDeal(seller, deadline, amount)`
    *   MetaMask pops up: gas estimate + contract interaction.
    *   Buyer confirms.
    *   Deal ID is created on-chain.

### Screen 3 — Deal Detail Page (Both sides)
This is the main screen.
*   **Show**:
    *   Deal ID
    *   Buyer address
    *   Seller address
    *   Amount
    *   Status (Created / Funded / Claimed / Disputed / Released)
    *   Deadline timer
    *   Action buttons (role-based)

---

## 3️⃣ Funding flow (ETH vs ERC-20)

### 🟡 ETH version (learning MVP)
*   User sees button: **Deposit ETH**
*   **Flow**:
    1.  Buyer clicks deposit.
    2.  MetaMask pops up with ETH value.
    3.  Buyer confirms.
    4.  Deal status → **Funded**.
*   *Simple, one transaction.*

### 🟢 ERC-20 version (real product)
This is where many beginners get confused—so here’s the clean UX.

#### Step A — Approve token (one-time per amount)
*   **Button**: Approve USDC
*   **What user sees**: “Allow escrow contract to use your USDC”
*   **MetaMask**: Shows Approve transaction.
*   **What happens**: `usdc.approve(escrowAddress, amount)`
*   **💡 Note**: This does not move money. It just gives permission.

#### Step B — Deposit
*   **Button**: Deposit USDC
*   **What happens**: `escrow.depositToken(dealId)`
*   **Result**:
    *   USDC moves from buyer → escrow contract.
    *   Deal becomes **Funded**.

**Why two steps?**
Because ERC-20 tokens require explicit permission. This is a feature, not a bug—it prevents theft.
Good DApps: explain this clearly, guide user step-by-step, and remember approvals.

---

## 4️⃣ Seller flow (delivery & claim)

### Seller views Deal Page
*   **Status**: Funded
*   **Seller sees**:
    *   “Funds locked”
    *   “Deliver work off-chain”
    *   Countdown to deadline

### After delivery
*   **If buyer is happy**:
    *   Buyer clicks: **Confirm Delivery**
    *   → Funds released
    *   → Deal closed
*   **If buyer disappears**:
    *   After deadline, Seller clicks: **Claim Payment**
    *   Status → **Claimed**
    *   Challenge window starts
    *   **UI shows**: “Buyer has 48 hours to challenge”

---

## 5️⃣ Buyer challenge flow
If buyer disagrees:
1.  Buyer clicks: **Challenge**
2.  Status → **Disputed**
3.  Funds frozen
4.  **UI shows**: “Dispute in progress. Arbiter will review.”

*No one can steal funds now.*

---

## 6️⃣ Finalization flow (automatic or arbiter)

### No challenge
After challenge window:
1.  Anyone can click: **Finalize**
2.  Funds → seller
3.  Deal closed
*(We allow anyone to trigger this to avoid stuck deals.)*

### Dispute case (v2)
**Arbiter UI**:
1.  Review evidence (off-chain)
2.  Buttons:
    *   Pay seller
    *   Refund buyer
    *   Split
3.  Smart contract enforces decision.

---

## 7️⃣ Where MetaMask fits (clear answer)
*   **MetaMask**:
    *   Holds keys
    *   Signs transactions
    *   Shows gas fees
*   **MetaMask does NOT**:
    *   Manage escrow
    *   Understand deal logic
    *   Store deal data

👉 **MetaMask = signer, not the app.**

---

## 8️⃣ Where revenue fits (UX perspective)
*   **Possible UI additions**:
    *   “Platform fee: 0.5%”
    *   “Dispute resolution fee applies only if challenged”
*   **Transparent fee breakdown**
*   **Smart contract**:
    *   Splits fee automatically
    *   Sends fee to treasury address

---

## *** DApp UX impact (important)
For ERC-20 deals, user flow becomes:
1.  Create Deal (price fixed)
2.  Approve token
3.  Deposit token
4.  Normal escrow flow continues