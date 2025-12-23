"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { type Address } from "viem";
import { DealStatus, ZERO_ADDRESS, type Deal } from "@/lib/contracts";

// Mock role type
export type MockRole = "buyer" | "seller" | "arbiter";

// Sample mock addresses
export const MOCK_ADDRESSES = {
    buyer: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8" as Address,
    seller: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC" as Address,
    arbiter: "0x90F79bf6EB2c4f870365E785982E1f101E93b906" as Address,
};

// Initial mock deals
const INITIAL_MOCK_DEALS: Deal[] = [
    {
        buyer: MOCK_ADDRESSES.buyer,
        seller: MOCK_ADDRESSES.seller,
        arbiter: MOCK_ADDRESSES.arbiter,
        token: ZERO_ADDRESS,
        amount: 0n,
        expectedAmount: 1000000000000000000n, // 1 ETH
        deadline: BigInt(Math.floor(Date.now() / 1000) + 86400 * 2), // 2 days from now
        claimTime: 0n,
        status: DealStatus.Created,
    },
    {
        buyer: MOCK_ADDRESSES.buyer,
        seller: MOCK_ADDRESSES.seller,
        arbiter: MOCK_ADDRESSES.arbiter,
        token: ZERO_ADDRESS,
        amount: 500000000000000000n, // 0.5 ETH
        expectedAmount: 500000000000000000n,
        deadline: BigInt(Math.floor(Date.now() / 1000) + 86400), // 1 day from now
        claimTime: 0n,
        status: DealStatus.Funded,
    },
    {
        buyer: MOCK_ADDRESSES.buyer,
        seller: MOCK_ADDRESSES.seller,
        arbiter: MOCK_ADDRESSES.arbiter,
        token: ZERO_ADDRESS,
        amount: 250000000000000000n, // 0.25 ETH
        expectedAmount: 250000000000000000n,
        deadline: BigInt(Math.floor(Date.now() / 1000) - 3600), // Expired 1 hour ago
        claimTime: BigInt(Math.floor(Date.now() / 1000) - 1800), // Claimed 30 mins ago
        status: DealStatus.Claimed,
    },
    {
        buyer: MOCK_ADDRESSES.buyer,
        seller: MOCK_ADDRESSES.seller,
        arbiter: MOCK_ADDRESSES.arbiter,
        token: ZERO_ADDRESS,
        amount: 0n,
        expectedAmount: 2000000000000000000n, // 2 ETH
        deadline: BigInt(Math.floor(Date.now() / 1000) - 86400 * 3),
        claimTime: 0n,
        status: DealStatus.Released,
    },
    // Add a disputed deal for arbiter testing
    {
        buyer: MOCK_ADDRESSES.buyer,
        seller: MOCK_ADDRESSES.seller,
        arbiter: MOCK_ADDRESSES.arbiter,
        token: ZERO_ADDRESS,
        amount: 750000000000000000n, // 0.75 ETH
        expectedAmount: 750000000000000000n,
        deadline: BigInt(Math.floor(Date.now() / 1000) - 86400),
        claimTime: BigInt(Math.floor(Date.now() / 1000) - 43200),
        status: DealStatus.Disputed,
    },
];

interface MockContextType {
    isMockMode: boolean;
    mockAddress: Address | undefined;
    mockRole: MockRole | undefined;
    deals: Deal[];
    nextDealId: number;
    createDeal: (seller: Address, arbiter: Address, token: Address, deadline: bigint, expectedAmount: bigint) => number;
    deposit: (dealId: number) => void;
    confirmDelivery: (dealId: number) => void;
    sellerClaim: (dealId: number) => void;
    challengeClaim: (dealId: number) => void;
    finalizeClaim: (dealId: number) => void;
    resolveDispute: (dealId: number, decision: number, buyerAmount: bigint) => void;
    getDeal: (dealId: number) => Deal | null;
    setMockAddress: (address: Address) => void;
    connectMockWallet: (role?: MockRole) => void;
    switchRole: (role: MockRole) => void;
    disconnectMockWallet: () => void;
}

const MockContext = createContext<MockContextType | null>(null);

export function useMock() {
    const context = useContext(MockContext);
    if (!context) {
        throw new Error("useMock must be used within MockProvider");
    }
    return context;
}

export function MockProvider({ children }: { children: ReactNode }) {
    const isMockMode = process.env.NEXT_PUBLIC_MOCK_MODE === "true";
    const [mockAddress, setMockAddress] = useState<Address | undefined>(undefined);
    const [mockRole, setMockRole] = useState<MockRole | undefined>(undefined);
    const [deals, setDeals] = useState<Deal[]>(INITIAL_MOCK_DEALS);
    const [nextDealId, setNextDealId] = useState(INITIAL_MOCK_DEALS.length);

    const connectMockWallet = useCallback((role: MockRole = "buyer") => {
        setMockRole(role);
        setMockAddress(MOCK_ADDRESSES[role]);
    }, []);

    const switchRole = useCallback((role: MockRole) => {
        setMockRole(role);
        setMockAddress(MOCK_ADDRESSES[role]);
    }, []);

    const disconnectMockWallet = useCallback(() => {
        setMockAddress(undefined);
        setMockRole(undefined);
    }, []);

    const createDeal = useCallback((
        seller: Address,
        arbiter: Address,
        token: Address,
        deadline: bigint,
        expectedAmount: bigint
    ): number => {
        const dealId = nextDealId;
        const newDeal: Deal = {
            buyer: mockAddress || MOCK_ADDRESSES.buyer,
            seller,
            arbiter,
            token,
            amount: 0n,
            expectedAmount,
            deadline,
            claimTime: 0n,
            status: DealStatus.Created,
        };
        setDeals(prev => [...prev, newDeal]);
        setNextDealId(prev => prev + 1);
        return dealId;
    }, [mockAddress, nextDealId]);

    const deposit = useCallback((dealId: number) => {
        setDeals(prev => prev.map((deal, idx) => {
            if (idx === dealId && deal.status === DealStatus.Created) {
                return { ...deal, amount: deal.expectedAmount, status: DealStatus.Funded };
            }
            return deal;
        }));
    }, []);

    const confirmDelivery = useCallback((dealId: number) => {
        setDeals(prev => prev.map((deal, idx) => {
            if (idx === dealId && deal.status === DealStatus.Funded) {
                return { ...deal, amount: 0n, status: DealStatus.Released };
            }
            return deal;
        }));
    }, []);

    const sellerClaim = useCallback((dealId: number) => {
        setDeals(prev => prev.map((deal, idx) => {
            if (idx === dealId && deal.status === DealStatus.Funded) {
                return {
                    ...deal,
                    status: DealStatus.Claimed,
                    claimTime: BigInt(Math.floor(Date.now() / 1000))
                };
            }
            return deal;
        }));
    }, []);

    const challengeClaim = useCallback((dealId: number) => {
        setDeals(prev => prev.map((deal, idx) => {
            if (idx === dealId && deal.status === DealStatus.Claimed) {
                return { ...deal, status: DealStatus.Disputed };
            }
            return deal;
        }));
    }, []);

    const finalizeClaim = useCallback((dealId: number) => {
        setDeals(prev => prev.map((deal, idx) => {
            if (idx === dealId && deal.status === DealStatus.Claimed) {
                return { ...deal, amount: 0n, status: DealStatus.Released };
            }
            return deal;
        }));
    }, []);

    const resolveDispute = useCallback((dealId: number, decision: number, buyerAmount: bigint) => {
        setDeals(prev => prev.map((deal, idx) => {
            if (idx === dealId && deal.status === DealStatus.Disputed) {
                const newStatus = decision === 0 ? DealStatus.Refunded : DealStatus.Released;
                return { ...deal, amount: 0n, status: newStatus };
            }
            return deal;
        }));
    }, []);

    const getDeal = useCallback((dealId: number): Deal | null => {
        return deals[dealId] || null;
    }, [deals]);

    return (
        <MockContext.Provider value={{
            isMockMode,
            mockAddress,
            mockRole,
            deals,
            nextDealId,
            createDeal,
            deposit,
            confirmDelivery,
            sellerClaim,
            challengeClaim,
            finalizeClaim,
            resolveDispute,
            getDeal,
            setMockAddress,
            connectMockWallet,
            switchRole,
            disconnectMockWallet,
        }}>
            {children}
        </MockContext.Provider>
    );
}

// Role Switcher Component
export function MockRoleSwitcher() {
    const { isMockMode, mockAddress, mockRole, switchRole, connectMockWallet, disconnectMockWallet } = useMock();

    if (!isMockMode) return null;

    if (!mockAddress) {
        return (
            <div className="flex gap-2">
                <button onClick={() => connectMockWallet("buyer")} className="btn-primary text-sm">
                    Connect as Buyer
                </button>
                <button onClick={() => connectMockWallet("seller")} className="btn-secondary text-sm">
                    Connect as Seller
                </button>
                <button onClick={() => connectMockWallet("arbiter")} className="btn-secondary text-sm">
                    Connect as Arbiter
                </button>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-3">
            <div className="flex bg-slate-800/50 rounded-lg p-1">
                <button
                    onClick={() => switchRole("buyer")}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${mockRole === "buyer"
                            ? "bg-purple-500 text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                >
                    Buyer
                </button>
                <button
                    onClick={() => switchRole("seller")}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${mockRole === "seller"
                            ? "bg-green-500 text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                >
                    Seller
                </button>
                <button
                    onClick={() => switchRole("arbiter")}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${mockRole === "arbiter"
                            ? "bg-yellow-500 text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                >
                    Arbiter
                </button>
            </div>
            <button
                onClick={disconnectMockWallet}
                className="text-xs text-slate-500 hover:text-slate-300"
            >
                Disconnect
            </button>
        </div>
    );
}
