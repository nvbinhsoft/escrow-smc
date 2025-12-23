# Escrow DApp

A decentralized escrow application for trustless freelance and B2B payments, built with Next.js, wagmi, and RainbowKit.

## Features

- 🔗 **Wallet Connect** - Connect with MetaMask, WalletConnect, and more via RainbowKit
- 📝 **Create Deals** - Set up escrow deals with seller, arbiter, amount, and deadline
- 💰 **ETH & Token Support** - Native ETH and ERC-20 token escrow
- ⚡ **Status-based Actions** - Role-aware UI showing relevant actions for buyer/seller/arbiter
- 🎨 **Premium Dark UI** - Glassmorphism design with smooth animations
- 🧪 **Mock Mode** - Test the full flow without a live blockchain

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:3000
```

## Environment Variables

Create a `.env.local` file:

```bash
# Contract addresses (replace with your deployed contracts)
NEXT_PUBLIC_ESCROW_ADDRESS=0x...
NEXT_PUBLIC_USDC_ADDRESS=0x...

# Network
NEXT_PUBLIC_CHAIN_ID=11155111

# WalletConnect - Get from https://cloud.walletconnect.com
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id

# Development mode (set to "true" to use mock data)
NEXT_PUBLIC_MOCK_MODE=true
```

## Mock Mode

For development without a deployed contract, set `NEXT_PUBLIC_MOCK_MODE=true`.

Mock mode features:
- Simulated wallet connection
- Pre-populated sample deals
- All actions work with simulated transactions
- No blockchain required

## Project Structure

```
escrow-dapp/
├── app/                  # Next.js App Router pages
│   ├── page.tsx         # Landing page
│   ├── create/          # Create deal form
│   └── deal/[id]/       # Deal detail & actions
├── components/           # React components
│   ├── Providers.tsx    # wagmi + RainbowKit providers
│   ├── NetworkGuard.tsx # Network validation
│   ├── ConfirmDialog.tsx # Confirmation modals
│   ├── DealTimer.tsx    # Countdown displays
│   └── DealTimeline.tsx # Event history
├── hooks/               # Custom React hooks
│   └── useTx.ts        # Transaction management
├── lib/                 # Utilities
│   ├── wagmi.ts        # wagmi config
│   ├── contracts.ts    # Contract ABIs & types
│   ├── format.ts       # Formatting utilities
│   └── mock.tsx        # Mock data provider
└── abis/               # Contract ABIs
    ├── Escrow.json
    └── ERC20.json
```

## Deal Flow

1. **Buyer creates deal** → Status: `Created`
2. **Buyer deposits funds** → Status: `Funded`
3. **Seller delivers off-chain**
4. **Happy path**: Buyer confirms → Status: `Released` ✅
5. **Or**: Seller claims after deadline → Status: `Claimed`
6. **Buyer can challenge** → Status: `Disputed`
7. **Arbiter resolves** → `Released` or `Refunded`

## Tech Stack

- [Next.js 15](https://nextjs.org/) - React framework
- [wagmi](https://wagmi.sh/) - Ethereum hooks
- [viem](https://viem.sh/) - TypeScript Ethereum library
- [RainbowKit](https://www.rainbowkit.com/) - Wallet connection UI
- [Tailwind CSS](https://tailwindcss.com/) - Styling

## Deployment

```bash
# Build for production
npm run build

# Deploy to Vercel
npx vercel
```

Before deploying, ensure:
1. Set real contract addresses
2. Get a WalletConnect Project ID
3. Set `NEXT_PUBLIC_MOCK_MODE=false`
