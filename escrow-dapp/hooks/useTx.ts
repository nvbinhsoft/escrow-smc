"use client";

import { useState, useCallback } from "react";
import { type Hash } from "viem";
import { getExplorerLink } from "@/lib/format";
import { useMock } from "@/lib/mock";

export type TxStatus = "idle" | "pending" | "confirming" | "success" | "error";

interface UseTxOptions {
    onSuccess?: () => void;
    onError?: (error: Error) => void;
}

interface UseTxReturn {
    status: TxStatus;
    txHash: Hash | undefined;
    error: Error | null;
    errorMessage: string | null;
    explorerLink: string | null;
    execute: (action: () => Promise<Hash | void>) => Promise<void>;
    executeWithMock: (mockAction: () => void, realAction: () => Promise<Hash | void>) => Promise<void>;
    reset: () => void;
}

// Parse common contract errors into user-friendly messages
function parseErrorMessage(error: Error): string {
    const message = error.message.toLowerCase();

    // User rejections
    if (message.includes("user rejected") || message.includes("user denied")) {
        return "Transaction was cancelled.";
    }

    // Network errors
    if (message.includes("wrong network") || message.includes("chain")) {
        return "Please switch to the Sepolia network.";
    }

    // Contract-specific errors
    if (message.includes("only buyer")) {
        return "Only the buyer can perform this action.";
    }
    if (message.includes("only seller")) {
        return "Only the seller can perform this action.";
    }
    if (message.includes("only arbiter")) {
        return "Only the arbiter can perform this action.";
    }
    if (message.includes("bad status")) {
        return "This action is not available in the current deal status.";
    }
    if (message.includes("wrong amount")) {
        return "The deposit amount doesn't match the expected amount.";
    }
    if (message.includes("not eth deal")) {
        return "This is not an ETH deal. Please use token deposit.";
    }
    if (message.includes("not token deal")) {
        return "This is not a token deal. Please use ETH deposit.";
    }
    if (message.includes("too early to claim")) {
        return "The deadline hasn't passed yet. You cannot claim before the deadline.";
    }
    if (message.includes("challenge window passed")) {
        return "The challenge window has already passed.";
    }
    if (message.includes("challenge window not over")) {
        return "The challenge window is still active. Please wait for it to expire.";
    }
    if (message.includes("insufficient funds") || message.includes("insufficient balance")) {
        return "Insufficient balance to complete this transaction.";
    }

    // Gas errors
    if (message.includes("gas")) {
        return "Transaction failed due to gas issues. Please try again.";
    }

    // Generic fallback
    return "Transaction failed. Please try again.";
}

export function useTx(options: UseTxOptions = {}): UseTxReturn {
    const { isMockMode } = useMock();
    const [status, setStatus] = useState<TxStatus>("idle");
    const [txHash, setTxHash] = useState<Hash | undefined>(undefined);
    const [error, setError] = useState<Error | null>(null);

    const errorMessage = error ? parseErrorMessage(error) : null;
    const explorerLink = txHash ? getExplorerLink(txHash, "tx") : null;

    const reset = useCallback(() => {
        setStatus("idle");
        setTxHash(undefined);
        setError(null);
    }, []);

    const execute = useCallback(async (action: () => Promise<Hash | void>) => {
        try {
            setStatus("pending");
            setError(null);

            const hash = await action();

            if (hash) {
                setTxHash(hash as Hash);
                setStatus("confirming");
                // Note: Actual confirmation waiting is handled by the component using useWaitForTransactionReceipt
                setTimeout(() => {
                    setStatus("success");
                    options.onSuccess?.();
                }, 1000);
            } else {
                setStatus("success");
                options.onSuccess?.();
            }
        } catch (err) {
            const e = err instanceof Error ? err : new Error(String(err));
            setError(e);
            setStatus("error");
            options.onError?.(e);
        }
    }, [options]);

    const executeWithMock = useCallback(async (
        mockAction: () => void,
        realAction: () => Promise<Hash | void>
    ) => {
        if (isMockMode) {
            try {
                setStatus("pending");
                setError(null);

                // Simulate network delay
                await new Promise(resolve => setTimeout(resolve, 1000));

                mockAction();

                setStatus("confirming");
                await new Promise(resolve => setTimeout(resolve, 500));

                setStatus("success");
                options.onSuccess?.();
            } catch (err) {
                const e = err instanceof Error ? err : new Error(String(err));
                setError(e);
                setStatus("error");
                options.onError?.(e);
            }
        } else {
            await execute(realAction);
        }
    }, [isMockMode, execute, options]);

    return {
        status,
        txHash,
        error,
        errorMessage,
        explorerLink,
        execute,
        executeWithMock,
        reset,
    };
}

// Status display component
export function TxStatusDisplay({
    status,
    errorMessage,
    explorerLink,
    successMessage = "Transaction confirmed!",
}: {
    status: TxStatus;
    errorMessage: string | null;
    explorerLink: string | null;
    successMessage?: string;
}) {
    if (status === "idle") return null;

    const statusConfig = {
        pending: {
            bg: "bg-blue-500/10 border-blue-500/30",
            text: "text-blue-300",
            message: "⏳ Waiting for signature...",
        },
        confirming: {
            bg: "bg-blue-500/10 border-blue-500/30",
            text: "text-blue-300",
            message: "⏳ Confirming transaction...",
        },
        success: {
            bg: "bg-green-500/10 border-green-500/30",
            text: "text-green-300",
            message: `✓ ${successMessage}`,
        },
        error: {
            bg: "bg-red-500/10 border-red-500/30",
            text: "text-red-300",
            message: errorMessage || "Transaction failed.",
        },
    };

    const config = statusConfig[status];
    if (!config) return null;

    return (
        <div className= {`glass-card p-4 mb-6 ${config.bg}`
}>
    <p className={ `text-sm ${config.text}` }>
        { config.message }
{
    explorerLink && status !== "error" && (
        <a 
            href={ explorerLink }
    target = "_blank"
    rel = "noopener noreferrer"
    className = "ml-2 text-blue-400 hover:underline"
        >
        View on Etherscan →
    </a>
        )
}
</p>
    </div>
  );
}
