"use client";

import { useAccount, useChainId } from "wagmi";
import { sepolia } from "wagmi/chains";

export function NetworkGuard({ children }: { children: React.ReactNode }) {
    const { isConnected } = useAccount();
    const chainId = useChainId();
    const isCorrectNetwork = chainId === sepolia.id;

    if (!isConnected) {
        return <>{children}</>;
    }

    if (!isCorrectNetwork) {
        return (
            <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center z-50">
                <div className="glass-card p-8 max-w-md text-center">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-warning/20 flex items-center justify-center">
                        <svg
                            className="w-8 h-8 text-warning"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                            />
                        </svg>
                    </div>
                    <h2 className="text-xl font-bold mb-2">Wrong Network</h2>
                    <p className="text-slate-400 mb-6">
                        Please switch to <span className="text-accent-light font-semibold">Sepolia Testnet</span> to use this DApp.
                    </p>
                    <p className="text-sm text-slate-500">
                        Connected to chain ID: {chainId}
                    </p>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
