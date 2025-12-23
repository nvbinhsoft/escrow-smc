"use client";

import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from "wagmi";
import { parseUnits } from "viem";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NetworkGuard } from "@/components/NetworkGuard";
import { escrowContract, ZERO_ADDRESS, USDC_ADDRESS } from "@/lib/contracts";
import { useMock, MockRoleSwitcher } from "@/lib/mock";

type AssetType = "ETH" | "USDC";

export default function CreateDealPage() {
    const router = useRouter();
    const wagmiAccount = useAccount();
    const { isMockMode, mockAddress, createDeal: mockCreateDeal, nextDealId: mockNextDealId } = useMock();

    // Use mock or wagmi based on mode
    const isConnected = isMockMode ? !!mockAddress : wagmiAccount.isConnected;
    const address = isMockMode ? mockAddress : wagmiAccount.address;

    const [seller, setSeller] = useState("");
    const [arbiter, setArbiter] = useState("");
    const [assetType, setAssetType] = useState<AssetType>("ETH");
    const [amount, setAmount] = useState("");
    const [deadlineHours, setDeadlineHours] = useState("48");
    const [showSummary, setShowSummary] = useState(false);
    const [mockTxPending, setMockTxPending] = useState(false);
    const [mockTxSuccess, setMockTxSuccess] = useState(false);

    // Read next deal ID before creating (wagmi)
    const { data: nextDealId } = useReadContract({
        ...escrowContract,
        functionName: "nextDealId",
        query: { enabled: !isMockMode },
    });

    // Write contract (wagmi)
    const {
        writeContract,
        data: txHash,
        isPending: isWritePending,
        error: writeError,
    } = useWriteContract();

    // Wait for transaction (wagmi)
    const {
        isLoading: isConfirming,
        isSuccess: isConfirmed,
    } = useWaitForTransactionReceipt({
        hash: txHash,
    });

    const isFormValid =
        seller.startsWith("0x") && seller.length === 42 &&
        arbiter.startsWith("0x") && arbiter.length === 42 &&
        parseFloat(amount) > 0 &&
        parseInt(deadlineHours) > 0;

    const handleCreateDeal = async () => {
        if (!isFormValid) return;

        const tokenAddress = assetType === "ETH" ? ZERO_ADDRESS : USDC_ADDRESS;
        const decimals = assetType === "ETH" ? 18 : 6;
        const expectedAmount = parseUnits(amount, decimals);
        const deadline = BigInt(Math.floor(Date.now() / 1000) + parseInt(deadlineHours) * 3600);

        if (isMockMode) {
            // Mock mode: simulate transaction
            setMockTxPending(true);
            setTimeout(() => {
                const newDealId = mockCreateDeal(
                    seller as `0x${string}`,
                    arbiter as `0x${string}`,
                    tokenAddress,
                    deadline,
                    expectedAmount
                );
                setMockTxPending(false);
                setMockTxSuccess(true);
                setTimeout(() => {
                    router.push(`/deal/${newDealId}`);
                }, 1000);
            }, 1500);
        } else {
            // Real mode: write to contract
            writeContract({
                ...escrowContract,
                functionName: "createDeal",
                args: [seller as `0x${string}`, arbiter as `0x${string}`, tokenAddress, deadline, expectedAmount],
            });
        }
    };

    // Redirect after confirmation (wagmi)
    if (!isMockMode && isConfirmed && nextDealId !== undefined) {
        router.push(`/deal/${nextDealId.toString()}`);
    }

    const isPending = isMockMode ? mockTxPending : isWritePending;
    const isSuccess = isMockMode ? mockTxSuccess : isConfirmed;

    if (!isConnected) {
        return (
            <NetworkGuard>
                <main className="min-h-screen flex items-center justify-center">
                    <div className="glass-card p-8 text-center max-w-sm w-full">
                        <h2 className="text-xl font-bold mb-4">Connect Wallet</h2>
                        <p className="text-slate-400 mb-6">Please connect your wallet to create a deal.</p>
                        <div className="flex flex-col gap-3">
                            {isMockMode ? <MockRoleSwitcher /> : <Link href="/" className="btn-primary">Go Home</Link>}
                        </div>
                    </div>
                </main>
            </NetworkGuard>
        );
    }

    return (
        <NetworkGuard>
            <main className="min-h-screen">
                {/* Header */}
                <header className="container-app py-6 flex justify-between items-center">
                    <Link href="/" className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                            <span className="text-white font-bold text-lg">E</span>
                        </div>
                        <span className="font-bold text-xl">Escrow</span>
                        {isMockMode && (
                            <span className="ml-2 px-2 py-0.5 bg-yellow-500/20 text-yellow-400 text-xs rounded-full font-medium">
                                MOCK
                            </span>
                        )}
                    </Link>
                    <div className="flex items-center gap-4">
                        {isMockMode && (
                            <div className="flex items-center gap-4">
                                <span className="text-xs text-slate-500">
                                    {address?.slice(0, 6)}...{address?.slice(-4)}
                                </span>
                                <MockRoleSwitcher />
                            </div>
                        )}
                        {!isMockMode && (
                            <span className="text-sm text-slate-400">
                                Connected: {address?.slice(0, 6)}...{address?.slice(-4)}
                            </span>
                        )}
                    </div>
                </header>

                <div className="container-app py-8 max-w-2xl mx-auto">
                    <h1 className="text-3xl font-bold mb-8 gradient-text">Create New Deal</h1>

                    {!showSummary ? (
                        <div className="glass-card p-8 space-y-6">
                            {/* Seller Address */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Seller Address
                                </label>
                                <input
                                    type="text"
                                    value={seller}
                                    onChange={(e) => setSeller(e.target.value)}
                                    placeholder="0x..."
                                    className="input-field font-mono"
                                />
                                {isMockMode && (
                                    <button
                                        type="button"
                                        onClick={() => setSeller("0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC")}
                                        className="text-xs text-purple-400 hover:underline mt-1"
                                    >
                                        Use mock seller address
                                    </button>
                                )}
                            </div>

                            {/* Arbiter Address */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Arbiter Address
                                </label>
                                <input
                                    type="text"
                                    value={arbiter}
                                    onChange={(e) => setArbiter(e.target.value)}
                                    placeholder="0x..."
                                    className="input-field font-mono"
                                />
                                {isMockMode && (
                                    <button
                                        type="button"
                                        onClick={() => setArbiter("0x90F79bf6EB2c4f870365E785982E1f101E93b906")}
                                        className="text-xs text-purple-400 hover:underline mt-1"
                                    >
                                        Use mock arbiter address
                                    </button>
                                )}
                            </div>

                            {/* Asset Type */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Payment Asset
                                </label>
                                <div className="flex gap-4">
                                    <button
                                        type="button"
                                        onClick={() => setAssetType("ETH")}
                                        className={`flex-1 py-3 px-4 rounded-lg border transition-all ${assetType === "ETH"
                                            ? "border-purple-500 bg-purple-500/20 text-white"
                                            : "border-slate-600 bg-slate-800/50 text-slate-400 hover:border-slate-500"
                                            }`}
                                    >
                                        <div className="font-bold">ETH</div>
                                        <div className="text-xs opacity-70">Native Ethereum</div>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAssetType("USDC")}
                                        className={`flex-1 py-3 px-4 rounded-lg border transition-all ${assetType === "USDC"
                                            ? "border-purple-500 bg-purple-500/20 text-white"
                                            : "border-slate-600 bg-slate-800/50 text-slate-400 hover:border-slate-500"
                                            }`}
                                    >
                                        <div className="font-bold">USDC</div>
                                        <div className="text-xs opacity-70">ERC-20 Token</div>
                                    </button>
                                </div>
                            </div>

                            {/* Amount */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Amount ({assetType})
                                </label>
                                <input
                                    type="number"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    placeholder="0.00"
                                    step="0.01"
                                    min="0"
                                    className="input-field"
                                />
                            </div>

                            {/* Deadline */}
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                    Deadline (hours from now)
                                </label>
                                <input
                                    type="number"
                                    value={deadlineHours}
                                    onChange={(e) => setDeadlineHours(e.target.value)}
                                    placeholder="48"
                                    min="1"
                                    className="input-field"
                                />
                                <p className="text-xs text-slate-500 mt-1">
                                    Seller can claim after this deadline if buyer doesn&apos;t confirm.
                                </p>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="button"
                                onClick={() => setShowSummary(true)}
                                disabled={!isFormValid}
                                className="btn-primary w-full"
                            >
                                Review Deal
                            </button>
                        </div>
                    ) : (
                        <div className="glass-card p-8 space-y-6">
                            <h2 className="text-xl font-bold">Confirm Deal Details</h2>

                            <div className="space-y-4 bg-slate-800/50 rounded-lg p-4">
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Seller</span>
                                    <span className="font-mono text-sm">{seller.slice(0, 10)}...{seller.slice(-8)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Arbiter</span>
                                    <span className="font-mono text-sm">{arbiter.slice(0, 10)}...{arbiter.slice(-8)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Asset</span>
                                    <span className="font-bold">{assetType}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Amount</span>
                                    <span className="font-bold">{amount} {assetType}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Deadline</span>
                                    <span>{deadlineHours} hours from now</span>
                                </div>
                            </div>

                            {writeError && (
                                <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4 text-red-300 text-sm">
                                    {writeError.message}
                                </div>
                            )}

                            {(txHash || isSuccess) && (
                                <div className="bg-blue-500/20 border border-blue-500/50 rounded-lg p-4">
                                    <p className="text-blue-300 text-sm">
                                        {isPending ? "Transaction pending..." : isSuccess ? "✓ Deal created! Redirecting..." : "Transaction submitted!"}
                                    </p>
                                </div>
                            )}

                            <div className="flex gap-4">
                                <button
                                    type="button"
                                    onClick={() => setShowSummary(false)}
                                    className="btn-secondary flex-1"
                                    disabled={isPending}
                                >
                                    Back
                                </button>
                                <button
                                    type="button"
                                    onClick={handleCreateDeal}
                                    disabled={isPending}
                                    className="btn-primary flex-1"
                                >
                                    {isPending ? "Creating..." : "Create Deal"}
                                </button>
                            </div>
                        </div>
                    )}

                    <p className="text-center text-slate-500 text-sm mt-8">
                        After creating the deal, you&apos;ll need to deposit funds to activate it.
                    </p>
                </div>
            </main>
        </NetworkGuard>
    );
}
