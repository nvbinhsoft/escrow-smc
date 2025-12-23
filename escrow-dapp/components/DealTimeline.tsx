"use client";

import { DealStatus } from "@/lib/contracts";
import { formatDate } from "@/lib/format";

export interface TimelineEvent {
    status: DealStatus;
    timestamp: number;
    actor?: string;
    amount?: bigint;
}

interface DealTimelineProps {
    events: TimelineEvent[];
}

const STATUS_CONFIG: Record<DealStatus, { label: string; icon: string; color: string }> = {
    [DealStatus.Created]: {
        label: "Deal Created",
        icon: "📝",
        color: "bg-blue-500",
    },
    [DealStatus.Funded]: {
        label: "Funds Deposited",
        icon: "💰",
        color: "bg-green-500",
    },
    [DealStatus.Claimed]: {
        label: "Seller Claimed",
        icon: "📤",
        color: "bg-yellow-500",
    },
    [DealStatus.Disputed]: {
        label: "Buyer Challenged",
        icon: "⚖️",
        color: "bg-red-500",
    },
    [DealStatus.Released]: {
        label: "Funds Released",
        icon: "✅",
        color: "bg-green-600",
    },
    [DealStatus.Refunded]: {
        label: "Funds Refunded",
        icon: "↩️",
        color: "bg-slate-500",
    },
};

export function DealTimeline({ events }: DealTimelineProps) {
    if (events.length === 0) {
        return (
            <div className="text-slate-500 text-center py-4">
                No events yet
            </div>
        );
    }

    return (
        <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-700" />

            {/* Events */}
            <div className="space-y-4">
                {events.map((event, index) => {
                    const config = STATUS_CONFIG[event.status];
                    const isLast = index === events.length - 1;

                    return (
                        <div key={index} className="relative flex gap-4">
                            {/* Icon */}
                            <div
                                className={`relative z-10 w-8 h-8 rounded-full ${config.color} flex items-center justify-center text-sm shadow-lg ${isLast ? "ring-2 ring-white/30 animate-pulse-glow" : ""
                                    }`}
                            >
                                {config.icon}
                            </div>

                            {/* Content */}
                            <div className="flex-1 pb-4">
                                <div className="flex items-center gap-2">
                                    <span className="font-medium text-white">{config.label}</span>
                                    {isLast && (
                                        <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full text-slate-300">
                                            Latest
                                        </span>
                                    )}
                                </div>
                                <div className="text-sm text-slate-400">
                                    {formatDate(BigInt(event.timestamp))}
                                </div>
                                {event.actor && (
                                    <div className="text-xs text-slate-500 font-mono mt-1">
                                        by {event.actor.slice(0, 6)}...{event.actor.slice(-4)}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// Generate timeline events from deal data (for mock mode)
export function generateMockTimeline(status: DealStatus, createdAt: number): TimelineEvent[] {
    const events: TimelineEvent[] = [
        { status: DealStatus.Created, timestamp: createdAt },
    ];

    if (status >= DealStatus.Funded) {
        events.push({ status: DealStatus.Funded, timestamp: createdAt + 3600 });
    }

    if (status === DealStatus.Claimed) {
        events.push({ status: DealStatus.Claimed, timestamp: createdAt + 86400 });
    }

    if (status === DealStatus.Disputed) {
        events.push({ status: DealStatus.Claimed, timestamp: createdAt + 86400 });
        events.push({ status: DealStatus.Disputed, timestamp: createdAt + 90000 });
    }

    if (status === DealStatus.Released) {
        events.push({ status: DealStatus.Released, timestamp: createdAt + 86400 * 2 });
    }

    if (status === DealStatus.Refunded) {
        events.push({ status: DealStatus.Refunded, timestamp: createdAt + 86400 * 2 });
    }

    return events;
}
