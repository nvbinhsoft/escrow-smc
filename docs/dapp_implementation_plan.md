# Escrow DApp Implementation Plan (Next.js + wagmi/viem + RainbowKit)

## 0) Scope & assumptions

*   **Network**: Sepolia
*   **Contract**: Your Escrow (Phase A+B+C) deployed + verified
*   **Payments supported**:
    *   ETH deals (token = `0x0`)
    *   ERC-20 deals (e.g., MockUSDC on Sepolia or real test token)
*   **Roles**: Buyer, Seller, Arbiter
*   **Deal state machine (from contract)**: Created, Funded, Released, Refunded, Claimed, Disputed
*   **Deliverable**: A DApp that lets users:
    *   Connect wallet
    *   Create deals
    *   Fund deals (ETH or ERC-20)
    *   Confirm delivery / claim / challenge / finalize
    *   Arbiter can resolve disputes
    *   Display statuses and guidance clearly

---

## Phase E1 — Project setup & foundations (Day 1)

### E1.1 Create project
*   Run command: `npx create-next-app@latest escrow-dapp` (TypeScript + App Router)
*   Install dependencies:
    *   `wagmi`, `viem`, `@tanstack/react-query`
    *   `@rainbow-me/rainbowkit`
    *   Optional UI: `tailwindcss` or `shadcn/ui` (recommended)

### E1.2 Environment config
*   Create `.env.local`:
    ```bash
    NEXT_PUBLIC_ESCROW_ADDRESS=0x...
    NEXT_PUBLIC_CHAIN_ID=11155111 # Sepolia
    NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=...
    # Optional token list
    NEXT_PUBLIC_USDC_ADDRESS=0x... # Mock or real token
    ```

### E1.3 Providers
*   Setup `lib/wagmi.ts` config:
    *   `chains`: `[sepolia]`
    *   `transport`: `default`
*   Wrap providers in `app/layout.tsx`:
    *   `WagmiProvider`
    *   `QueryClientProvider`
    *   `RainbowKitProvider`

**Acceptance criteria**
*   [ ] App boots locally
*   [ ] Connect wallet works
*   [ ] Correctly detects Sepolia vs wrong network

---

## Phase E2 — Contract integration layer (Day 1–2)

### E2.1 ABI management
*   Create `abis/Escrow.json` (ABI only)
*   Create `abis/ERC20.json` minimal ABI:
    *   `decimals`, `symbol`, `balanceOf`, `allowance`, `approve`

### E2.2 Contract helpers
*   Create `lib/contracts.ts`:
    *   Constants: `ESCROW_ADDRESS`, `ZERO_ADDRESS`
    *   Exports: `escrowContract = { address, abi }`
    *   Exports: `erc20Abi`

### E2.3 Formatting utilities
*   Create `lib/format.ts`:
    *   `formatTokenAmount(value, decimals)`
    *   `parseTokenAmount(input, decimals)` (safe parsing)
    *   `shortAddress(addr)`

**Acceptance criteria**
*   [ ] Can read `nextDealId()` and `deals(id)` via wagmi in a test component

---

## Phase E3 — UI Pages & flows (core product) (Day 2–4)

### E3.1 Page: Landing (`/`)
*   **Purpose**: Explain + connect
*   **Components**:
    *   Connect button (RainbowKit)
    *   Show address & chain status (Sepolia OK / wrong network)
    *   CTA links: “Create Deal”, “Open Deal by ID”
*   **Files**:
    *   `app/page.tsx`
    *   `components/NetworkGuard.tsx`

**Acceptance criteria**
*   [ ] User can connect and see status
*   [ ] Wrong network warning shown

### E3.2 Page: Create Deal (`/create`)
*   **Purpose**: Buyer creates deal
*   **Form fields**:
    *   Seller address (required)
    *   Arbiter address (required)
    *   Asset:
        *   ETH (token = `0x0`)
        *   USDC (token = env address) (or a dropdown list later)
    *   Amount input
    *   Deadline (date/time picker or “hours from now” simple input)
*   **Confirm summary panel**
*   **Actions**:
    *   On submit: call `createDeal(seller, arbiter, token, deadline, expectedAmount)`
    *   Wait for tx confirmation
    *   Derive dealId:
        *   Simplest: `dealId = nextDealIdBeforeTx` (read it before sending tx)
        *   Or parse from event logs (advanced)
    *   Redirect to `/deal/[dealId]`
*   **Files**:
    *   `app/create/page.tsx`
    *   `components/CreateDealForm.tsx`
    *   `components/TxStatus.tsx` (pending/success/error)

**Acceptance criteria**
*   [ ] Creates ETH deal and redirects to Deal page
*   [ ] Creates ERC-20 deal and redirects

### E3.3 Page: Deal Detail (`/deal/[id]`)
*   **Purpose**: Both sides interact with the deal
*   **Display**:
    *   Deal info: buyer, seller, arbiter, token, expectedAmount
    *   Status label
    *   Deadline countdown
    *   `claimTime` + challenge window (if claimed)
    *   User role detection: `isBuyer` / `isSeller` / `isArbiter`
*   **Action buttons (role + status based)**:
    *   **Status: Created**
        *   Buyer:
            *   ETH deal: Deposit (ETH)
            *   ERC-20 deal: Approve token (if allowance < expectedAmount) -> Deposit token (if allowance OK)
        *   Seller: Show “Waiting for funding”
        *   Arbiter: No action
    *   **Status: Funded**
        *   Buyer: Confirm Delivery
        *   Seller: “Deliver work off-chain” + show Claim after deadline (disabled until deadline)
    *   **Status: Claimed**
        *   Buyer: Challenge (until claimTime + window)
        *   Anyone: Finalize (enabled after window)
    *   **Status: Disputed**
        *   Arbiter: Show resolve panel: Refund Buyer, Pay Seller, or Split (input buyer refund amount)
        *   Others: Read-only “In dispute”
    *   **Status: Released / Refunded**
        *   Show “Completed”
        *   Links to tx hash if available
*   **Files**:
    *   `app/deal/[id]/page.tsx`
    *   `components/DealSummary.tsx`
    *   `components/DealActions.tsx`
    *   `components/ApproveAndDeposit.tsx` (ERC-20)
    *   `components/ArbiterPanel.tsx`

**Acceptance criteria**
*   [ ] Can read and render deal state correctly
*   [ ] ETH deposit works
*   [ ] ERC-20 approve+deposit works
*   [ ] Confirm/Claim/Challenge/Finalize work when allowed
*   [ ] Arbiter can resolve dispute

---

## Phase E4 — Transaction UX & reliability (Day 4–5)

### E4.1 Unified tx wrapper
*   Create a hook: `hooks/useTx.ts`
*   **Features**:
    *   Show “pending”
    *   Show “confirmed”
    *   Show “failed + reason”
    *   Capture tx hash and display a “View on Etherscan” link (chain-aware)

### E4.2 Error handling
*   Parse common errors:
    *   “User rejected request”
    *   “Wrong network”
    *   “Only buyer/seller/arbiter”
    *   “Bad status”
    *   “Wrong amount”
    *   “Not token deal / Not ETH deal”
*   Display friendly messages

### E4.3 Loading & caching
*   Use `@tanstack/react-query` via wagmi
*   `refetchInterval` on Deal page (e.g., every 5–10s)
*   Add “Refresh” button

**Acceptance criteria**
*   [ ] UX feels stable
*   [ ] Errors are understandable to non-technical users

---

## Phase E5 — Event indexing (optional but very useful) (Day 5–6)

### E5.1 Listen to events
*   `useWatchContractEvent` for: `DealCreated`, `Deposited`, `SellerClaimed`, etc.
*   Update UI instantly without polling

### E5.2 Deal history timeline
*   Show a timeline component based on events observed
*   (Optional) Use a lightweight backend later for full history

**Acceptance criteria**
*   [ ] Deal page updates in near real-time

---

## Phase E6 — Production polishing checklist (Day 6–7)

### E6.1 Security UX
*   Confirm dialogs:
    *   “You are about to deposit X”
    *   “You are about to release funds”
*   Disable actions when not eligible

### E6.2 Product details
*   Fee placeholder (Phase F later)
*   Evidence upload link placeholder (off-chain)
*   Arbiter contact section

### E6.3 Deployment
*   Deploy DApp to Vercel / Netlify
*   Env vars set for production
*   Basic README: how to run + how to deploy

**Acceptance criteria**
*   [ ] Anyone with a wallet can use your DApp on Sepolia end-to-end