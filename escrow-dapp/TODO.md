# Pre-Production Checklist

## WalletConnect Setup (Required)

Before deploying to production:

1. Go to [WalletConnect Cloud](https://cloud.walletconnect.com/)
2. Create a free account
3. Create a new project
4. Copy the **Project ID**
5. Update `.env.local`:
   ```
   NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_actual_project_id
   ```

## Contract Addresses

- [ ] Verify Escrow contract address in `.env.local`
- [ ] Verify MockUSDC address (if using ERC-20)

## Environment Variables

Ensure all environment variables are set in your production environment (Vercel/Netlify):
- `NEXT_PUBLIC_ESCROW_ADDRESS`
- `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`
- `NEXT_PUBLIC_USDC_ADDRESS` (optional)
