"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";
import Link from "next/link";
import { NetworkGuard } from "@/components/NetworkGuard";
import { useMock, MockRoleSwitcher } from "@/lib/mock";

export default function Home() {
  const wagmiAccount = useAccount();
  const { isMockMode, mockAddress, mockRole, deals } = useMock();

  // Use mock address if in mock mode, otherwise use wagmi
  const isConnected = isMockMode ? !!mockAddress : wagmiAccount.isConnected;
  const address = isMockMode ? mockAddress : wagmiAccount.address;

  return (
    <NetworkGuard>
      <main className="min-h-screen flex flex-col">
        {/* Header */}
        <header className="container-app py-6 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
              <span className="text-white font-bold text-lg">E</span>
            </div>
            <span className="font-bold text-xl">Escrow</span>
            {isMockMode && (
              <span className="ml-2 px-2 py-0.5 bg-yellow-500/20 text-yellow-400 text-xs rounded-full font-medium">
                MOCK MODE
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            {isMockMode && mockRole && (
              <span className="text-xs text-slate-500">
                {address?.slice(0, 6)}...{address?.slice(-4)}
              </span>
            )}
            {isMockMode ? <MockRoleSwitcher /> : <ConnectButton />}
          </div>
        </header>

        {/* Hero */}
        <section className="flex-1 flex items-center justify-center px-4">
          <div className="text-center max-w-3xl">
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              <span className="gradient-text">Trustless Escrow</span>
              <br />
              for Modern Payments
            </h1>
            <p className="text-xl text-slate-400 mb-10 max-w-2xl mx-auto">
              Secure escrow for freelance & B2B payments. No platform custody.
              Automatic release or dispute protection — all powered by smart contracts.
            </p>

            {isConnected ? (
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/create" className="btn-primary text-center">
                  Create New Deal
                </Link>
                <Link href="/deal" className="btn-secondary text-center">
                  Open Deal by ID
                </Link>
              </div>
            ) : (
              <div className="glass-card p-8 inline-block">
                <p className="text-slate-400 mb-4">Connect your wallet to get started</p>
                {isMockMode ? <MockRoleSwitcher /> : <ConnectButton />}
              </div>
            )}

            {/* Mock Mode: Show existing deals */}
            {isMockMode && isConnected && deals.length > 0 && (
              <div className="mt-12">
                <h2 className="text-lg font-semibold text-slate-300 mb-4">Sample Deals (Mock Data)</h2>
                <div className="grid sm:grid-cols-2 gap-4 max-w-xl mx-auto">
                  {deals.slice(0, 4).map((deal, idx) => (
                    <Link
                      key={idx}
                      href={`/deal/${idx}`}
                      className="glass-card p-4 text-left hover:border-purple-500/50 transition-all"
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold">Deal #{idx}</span>
                        <span className={`badge badge-${["created", "funded", "released", "refunded", "claimed", "disputed"][deal.status]}`}>
                          {["Created", "Funded", "Released", "Refunded", "Claimed", "Disputed"][deal.status]}
                        </span>
                      </div>
                      <p className="text-sm text-slate-400">
                        {(Number(deal.expectedAmount) / 1e18).toFixed(4)} ETH
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Features */}
        <section className="container-app py-16">
          <div className="grid md:grid-cols-3 gap-6">
            <div className="glass-card p-6">
              <div className="w-12 h-12 rounded-lg bg-blue-500/20 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 className="font-bold text-lg mb-2">No Custody</h3>
              <p className="text-slate-400 text-sm">
                Funds are held by smart contracts, not a company. Only you control your money.
              </p>
            </div>

            <div className="glass-card p-6">
              <div className="w-12 h-12 rounded-lg bg-green-500/20 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="font-bold text-lg mb-2">Automatic Release</h3>
              <p className="text-slate-400 text-sm">
                Funds release automatically when conditions are met. No human intervention needed.
              </p>
            </div>

            <div className="glass-card p-6">
              <div className="w-12 h-12 rounded-lg bg-purple-500/20 flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                </svg>
              </div>
              <h3 className="font-bold text-lg mb-2">Fair Disputes</h3>
              <p className="text-slate-400 text-sm">
                If something goes wrong, an arbiter can fairly resolve disputes without bias.
              </p>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="container-app py-6 border-t border-slate-800">
          <p className="text-center text-slate-500 text-sm">
            Built on Ethereum • {isMockMode ? "Mock Mode" : "Sepolia Testnet"}
          </p>
        </footer>
      </main>
    </NetworkGuard>
  );
}
