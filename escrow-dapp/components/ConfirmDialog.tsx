"use client";

import { useState, useCallback } from "react";

interface ConfirmDialogProps {
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: "primary" | "danger";
    onConfirm: () => void;
    onCancel: () => void;
}

export function ConfirmDialog({
    isOpen,
    title,
    message,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    variant = "primary",
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    if (!isOpen) return null;

    const confirmButtonClass = variant === "danger"
        ? "bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600"
        : "bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
                onClick={onCancel}
            />

            {/* Dialog */}
            <div className="relative glass-card p-6 max-w-md w-full mx-4 animate-in fade-in zoom-in-95 duration-200">
                <h3 className="text-xl font-bold mb-3">{title}</h3>
                <p className="text-slate-400 mb-6">{message}</p>

                <div className="flex gap-3">
                    <button
                        onClick={onCancel}
                        className="btn-secondary flex-1"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        onClick={onConfirm}
                        className={`flex-1 text-white font-semibold py-3 px-4 rounded-lg transition-all ${confirmButtonClass}`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

// Hook for managing confirm dialog state
export function useConfirmDialog() {
    const [isOpen, setIsOpen] = useState(false);
    const [config, setConfig] = useState<{
        title: string;
        message: string;
        confirmLabel?: string;
        cancelLabel?: string;
        variant?: "primary" | "danger";
        onConfirm: () => void;
    } | null>(null);

    const showConfirm = useCallback((
        title: string,
        message: string,
        onConfirm: () => void,
        options?: {
            confirmLabel?: string;
            cancelLabel?: string;
            variant?: "primary" | "danger";
        }
    ) => {
        setConfig({
            title,
            message,
            onConfirm,
            ...options,
        });
        setIsOpen(true);
    }, []);

    const handleConfirm = useCallback(() => {
        config?.onConfirm();
        setIsOpen(false);
    }, [config]);

    const handleCancel = useCallback(() => {
        setIsOpen(false);
    }, []);

    const dialogProps: ConfirmDialogProps = {
        isOpen,
        title: config?.title || "",
        message: config?.message || "",
        confirmLabel: config?.confirmLabel,
        cancelLabel: config?.cancelLabel,
        variant: config?.variant,
        onConfirm: handleConfirm,
        onCancel: handleCancel,
    };

    return {
        showConfirm,
        dialogProps,
        ConfirmDialog,
    };
}
