"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NetworkGuard } from "@/components/NetworkGuard";

export default function DealIndexPage() {
    const router = useRouter();
    const [dealId, setDealId] = useState("");

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (dealId.trim()) {
            router.push(`/deal/${dealId.trim()}`);
        }
    };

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
                    </Link>
                </header>

                <div className="container-app py-16 max-w-md mx-auto">
                    <div className="text-center mb-8">
                        <h1 className="text-3xl font-bold mb-4 gradient-text">Open a Deal</h1>
                        <p className="text-slate-400">Enter a Deal ID to view its details and actions.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="glass-card p-8 space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">
                                Deal ID
                            </label>
                            <input
                                type="number"
                                value={dealId}
                                onChange={(e) => setDealId(e.target.value)}
                                placeholder="0"
                                min="0"
                                className="input-field text-center text-2xl"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={!dealId.trim()}
                            className="btn-primary w-full"
                        >
                            View Deal
                        </button>
                    </form>

                    <p className="text-center text-slate-500 text-sm mt-8">
                        Don&apos;t have a deal yet?{" "}
                        <Link href="/create" className="text-purple-400 hover:underline">
                            Create one
                        </Link>
                    </p>
                </div>
            </main>
        </NetworkGuard>
    );
}
