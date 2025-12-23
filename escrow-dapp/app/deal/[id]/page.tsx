"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { NetworkGuard } from "@/components/NetworkGuard";
import { useMock, MockRoleSwitcher } from "@/lib/mock";
import {
    escrowContract,
    DealStatus,
    STATUS_LABELS,
    STATUS_BADGE_CLASS,
    ZERO_ADDRESS,
    CHALLENGE_WINDOW,
    type Deal,
} from "@/lib/contracts";
import {
    formatTokenAmount,
    shortAddress,
    formatDate,
    formatCountdown,
    isDeadlinePassed,
    isChallengeWindowPassed,
    getExplorerLink,
    isEthDeal,
} from "@/lib/format";
import { useState } from "react";

export default function DealDetailPage() {
    const params = useParams();
    const dealId = params.id as string;
    const wagmiAccount = useAccount();

    // Mock context
    const {
        isMockMode,
        mockAddress,
        getDeal,
        deposit: mockDeposit,
        confirmDelivery: mockConfirmDelivery,
        sellerClaim: mockSellerClaim,
        challengeClaim: mockChallengeClaim,
        finalizeClaim: mockFinalizeClaim,
        resolveDispute: mockResolveDispute,
    } = useMock();

    const [mockTxPending, setMockTxPending] = useState(false);
    const [mockTxSuccess, setMockTxSuccess] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    // Use mock or wagmi address
    const address = isMockMode ? mockAddress : wagmiAccount.address;

    // Read deal data (mock or wagmi)
    const mockDeal = isMockMode ? getDeal(parseInt(dealId)) : null;

    const { data: wagmiDealData, isLoading: wagmiLoading, refetch } = useReadContract({
        ...escrowContract,
        functionName: "deals",
        args: [BigInt(dealId || "0")],
        query: { enabled: !isMockMode },
    });

    // Write contract hooks (wagmi only)
    const { writeContract, data: txHash, isPending: wagmiPending } = useWriteContract();
    const { isLoading: isConfirming, isSuccess: wagmiSuccess } = useWaitForTransactionReceipt({ hash: txHash });

    // Refetch after successful transaction
    if (wagmiSuccess) {
        setTimeout(() => refetch(), 2000);
    }

    const isLoading = isMockMode ? false : wagmiLoading;
    const isPending = isMockMode ? mockTxPending : wagmiPending;
    const isSuccess = isMockMode ? mockTxSuccess : wagmiSuccess;

    // Parse deal data
    const deal: Deal | null = isMockMode
        ? mockDeal
        : wagmiDealData
            ? {
                buyer: wagmiDealData[0],
                seller: wagmiDealData[1],
                arbiter: wagmiDealData[2],
                token: wagmiDealData[3],
                amount: wagmiDealData[4],
                expectedAmount: wagmiDealData[5],
                deadline: wagmiDealData[6],
                claimTime: wagmiDealData[7],
                status: wagmiDealData[8] as DealStatus,
            }
            : null;

    // Role detection
    const isBuyer = address && deal?.buyer.toLowerCase() === address.toLowerCase();
    const isSeller = address && deal?.seller.toLowerCase() === address.toLowerCase();
    const isArbiter = address && deal?.arbiter.toLowerCase() === address.toLowerCase();
    const role = isBuyer ? "Buyer" : isSeller ? "Seller" : isArbiter ? "Arbiter" : "Viewer";

    // Token info
    const isEth = deal ? isEthDeal(deal.token) : true;
    const decimals = isEth ? 18 : 6;
    const symbol = isEth ? "ETH" : "USDC";

    // Helper for mock transactions
    const executeMockAction = (action: () => void) => {
        setMockTxPending(true);
        setMockTxSuccess(false);
        setTimeout(() => {
            action();
            setMockTxPending(false);
            setMockTxSuccess(true);
            setRefreshKey(prev => prev + 1);
            setTimeout(() => setMockTxSuccess(false), 2000);
        }, 1000);
    };

    // Actions
    const handleDeposit = () => {
        if (isMockMode) {
            executeMockAction(() => mockDeposit(parseInt(dealId)));
        } else if (deal) {
            writeContract({
                ...escrowContract,
                functionName: "deposit",
                args: [BigInt(dealId)],
                value: deal.expectedAmount,
            });
        }
    };

    const handleConfirmDelivery = () => {
        if (isMockMode) {
            executeMockAction(() => mockConfirmDelivery(parseInt(dealId)));
        } else {
            writeContract({
                ...escrowContract,
                functionName: "confirmDelivery",
                args: [BigInt(dealId)],
            });
        }
    };

    const handleSellerClaim = () => {
        if (isMockMode) {
            executeMockAction(() => mockSellerClaim(parseInt(dealId)));
        } else {
            writeContract({
                ...escrowContract,
                functionName: "sellerClaim",
                args: [BigInt(dealId)],
            });
        }
    };

    const handleChallenge = () => {
        if (isMockMode) {
            executeMockAction(() => mockChallengeClaim(parseInt(dealId)));
        } else {
            writeContract({
                ...escrowContract,
                functionName: "challengeClaim",
                args: [BigInt(dealId)],
            });
        }
    };

    const handleFinalize = () => {
        if (isMockMode) {
            executeMockAction(() => mockFinalizeClaim(parseInt(dealId)));
        } else {
            writeContract({
                ...escrowContract,
                functionName: "finalizeClaim",
                args: [BigInt(dealId)],
            });
        }
    };

    const handleResolve = (decision: number) => {
        if (isMockMode) {
            executeMockAction(() => mockResolveDispute(parseInt(dealId), decision, 0n));
        } else {
            writeContract({
                ...escrowContract,
                functionName: "resolveDispute",
                args: [BigInt(dealId), decision, 0n],
            });
        }
    };

    if (isLoading) {
        return (
            <NetworkGuard>
                <main className="min-h-screen flex items-center justify-center">
                    <div className="animate-pulse text-slate-400">Loading deal...</div>
                </main>
            </NetworkGuard>
        );
    }

    if (!deal || deal.buyer === ZERO_ADDRESS) {
        return (
            <NetworkGuard>
                <main className="min-h-screen flex items-center justify-center">
                    <div className="glass-card p-8 text-center">
                        <h2 className="text-xl font-bold mb-4">Deal Not Found</h2>
                        <p className="text-slate-400 mb-6">Deal #{dealId} does not exist.</p>
                        <Link href="/" className="btn-primary">Go Home</Link>
                    </div>
                </main>
            </NetworkGuard>
        );
    }

    return (
        <NetworkGuard>
            <main className="min-h-screen" key={refreshKey}>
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
                                Role: <span className="text-white font-medium">{role}</span>
                            </span>
                        )}
                    </div>
                </header>

                <div className="container-app py-8 max-w-3xl mx-auto">
                    {/* Title */}
                    <div className="flex items-center gap-4 mb-8">
                        <h1 className="text-3xl font-bold">Deal #{dealId}</h1>
                        <span className={`badge ${STATUS_BADGE_CLASS[deal.status]}`}>
                            {STATUS_LABELS[deal.status]}
                        </span>
                    </div>

                    {/* Deal Info Card */}
                    <div className="glass-card p-6 mb-6">
                        <h2 className="text-lg font-bold mb-4">Deal Information</h2>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-3">
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Buyer</span>
                                    <a
                                        href={getExplorerLink(deal.buyer, "address")}
                                        target="_blank"
                                        className="font-mono text-sm text-purple-400 hover:underline"
                                    >
                                        {shortAddress(deal.buyer)} {isBuyer && "(You)"}
                                    </a>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Seller</span>
                                    <a
                                        href={getExplorerLink(deal.seller, "address")}
                                        target="_blank"
                                        className="font-mono text-sm text-purple-400 hover:underline"
                                    >
                                        {shortAddress(deal.seller)} {isSeller && "(You)"}
                                    </a>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Arbiter</span>
                                    <a
                                        href={getExplorerLink(deal.arbiter, "address")}
                                        target="_blank"
                                        className="font-mono text-sm text-purple-400 hover:underline"
                                    >
                                        {shortAddress(deal.arbiter)} {isArbiter && "(You)"}
                                    </a>
                                </div>
                            </div>
                            <div className="space-y-3">
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Amount</span>
                                    <span className="font-bold">
                                        {formatTokenAmount(deal.expectedAmount, decimals)} {symbol}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Deadline</span>
                                    <span>{formatDate(deal.deadline)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Time Left</span>
                                    <span className={isDeadlinePassed(deal.deadline) ? "text-red-400" : "text-green-400"}>
                                        {formatCountdown(deal.deadline)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Transaction Status */}
                    {(txHash || isPending || isSuccess) && (
                        <div className={`glass-card p-4 mb-6 ${isSuccess ? "bg-green-500/10 border-green-500/30" : "bg-blue-500/10 border-blue-500/30"}`}>
                            <p className={`text-sm ${isSuccess ? "text-green-300" : "text-blue-300"}`}>
                                {isPending ? "⏳ Transaction processing..." : isSuccess ? "✓ Transaction confirmed!" : "Transaction submitted"}
                                {txHash && !isMockMode && (
                                    <a
                                        href={getExplorerLink(txHash, "tx")}
                                        target="_blank"
                                        className="ml-2 text-blue-400 hover:underline"
                                    >
                                        View on Etherscan →
                                    </a>
                                )}
                            </p>
                        </div>
                    )}

                    {/* Actions Card */}
                    <div className="glass-card p-6">
                        <h2 className="text-lg font-bold mb-4">Actions</h2>

                        {/* Status: Created */}
                        {deal.status === DealStatus.Created && (
                            <div className="space-y-4">
                                {isBuyer && isEth && (
                                    <button onClick={handleDeposit} disabled={isPending} className="btn-primary w-full">
                                        {isPending ? "Processing..." : `Deposit ${formatTokenAmount(deal.expectedAmount, decimals)} ETH`}
                                    </button>
                                )}
                                {isBuyer && !isEth && (
                                    <p className="text-slate-400 text-center py-4">
                                        Token deposit requires approval first (coming soon)
                                    </p>
                                )}
                                {isSeller && (
                                    <p className="text-slate-400 text-center py-4">
                                        ⏳ Waiting for buyer to fund this deal...
                                    </p>
                                )}
                                {!isBuyer && !isSeller && (
                                    <p className="text-slate-400 text-center py-4">
                                        This deal is waiting to be funded by the buyer.
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Status: Funded */}
                        {deal.status === DealStatus.Funded && (
                            <div className="space-y-4">
                                {isBuyer && (
                                    <button onClick={handleConfirmDelivery} disabled={isPending} className="btn-primary w-full">
                                        {isPending ? "Processing..." : "✓ Confirm Delivery & Release Funds"}
                                    </button>
                                )}
                                {isSeller && (
                                    <>
                                        <p className="text-slate-400 text-center py-2">
                                            📦 Deliver your work off-chain. Once complete, wait for buyer to confirm.
                                        </p>
                                        {isDeadlinePassed(deal.deadline) ? (
                                            <button onClick={handleSellerClaim} disabled={isPending} className="btn-secondary w-full">
                                                {isPending ? "Processing..." : "Claim Payment (Deadline Passed)"}
                                            </button>
                                        ) : (
                                            <p className="text-sm text-slate-500 text-center">
                                                You can claim after deadline: {formatDate(deal.deadline)}
                                            </p>
                                        )}
                                    </>
                                )}
                                {!isBuyer && !isSeller && (
                                    <p className="text-slate-400 text-center py-4">
                                        ✅ This deal is funded and awaiting delivery confirmation.
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Status: Claimed */}
                        {deal.status === DealStatus.Claimed && (
                            <div className="space-y-4">
                                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 text-center">
                                    <p className="text-yellow-300 font-medium">⚠️ Seller has claimed. Challenge window active.</p>
                                    <p className="text-sm text-yellow-400 mt-1">
                                        Ends: {formatDate(BigInt(Number(deal.claimTime)) + CHALLENGE_WINDOW)}
                                    </p>
                                </div>
                                {isBuyer && !isChallengeWindowPassed(deal.claimTime, CHALLENGE_WINDOW) && (
                                    <button onClick={handleChallenge} disabled={isPending} className="btn-primary w-full bg-gradient-to-r from-red-500 to-orange-500">
                                        {isPending ? "Processing..." : "🚨 Challenge Claim"}
                                    </button>
                                )}
                                {isChallengeWindowPassed(deal.claimTime, CHALLENGE_WINDOW) && (
                                    <button onClick={handleFinalize} disabled={isPending} className="btn-primary w-full">
                                        {isPending ? "Processing..." : "Finalize & Pay Seller"}
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Status: Disputed */}
                        {deal.status === DealStatus.Disputed && (
                            <div className="space-y-4">
                                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-center">
                                    <p className="text-red-300 font-medium">⚖️ Deal is in dispute.</p>
                                    <p className="text-sm text-red-400 mt-1">
                                        Funds are frozen. Arbiter will resolve.
                                    </p>
                                </div>
                                {isArbiter && (
                                    <div className="space-y-3">
                                        <p className="text-sm text-slate-400 text-center">As the arbiter, you can resolve this dispute:</p>
                                        <div className="grid grid-cols-2 gap-3">
                                            <button
                                                onClick={() => handleResolve(0)}
                                                disabled={isPending}
                                                className="btn-secondary"
                                            >
                                                Refund Buyer
                                            </button>
                                            <button
                                                onClick={() => handleResolve(1)}
                                                disabled={isPending}
                                                className="btn-primary"
                                            >
                                                Pay Seller
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Status: Released/Refunded */}
                        {(deal.status === DealStatus.Released || deal.status === DealStatus.Refunded) && (
                            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 text-center">
                                <p className="text-green-300 font-medium text-lg">
                                    {deal.status === DealStatus.Released ? "✅ Funds released to seller" : "↩️ Funds refunded to buyer"}
                                </p>
                                <p className="text-sm text-slate-400 mt-2">This deal is complete.</p>
                            </div>
                        )}
                    </div>

                    {/* Back link */}
                    <div className="text-center mt-8">
                        <Link href="/" className="text-slate-400 hover:text-white">
                            ← Back to Home
                        </Link>
                    </div>
                </div>
            </main>
        </NetworkGuard>
    );
}
