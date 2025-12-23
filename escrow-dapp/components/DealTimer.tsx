"use client";

import { useEffect, useState } from "react";
import { type Deal, DealStatus, CHALLENGE_WINDOW } from "@/lib/contracts";
import { formatCountdown, isDeadlinePassed, isChallengeWindowPassed } from "@/lib/format";

interface DealTimerProps {
    deal: Deal;
    onExpire?: () => void;
}

export function DealTimer({ deal, onExpire }: DealTimerProps) {
    const [, setTick] = useState(0);

    // Update every second
    useEffect(() => {
        const interval = setInterval(() => {
            setTick(t => t + 1);
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    // Determine which timer to show based on status
    const getTimerInfo = () => {
        if (deal.status === DealStatus.Created || deal.status === DealStatus.Funded) {
            const expired = isDeadlinePassed(deal.deadline);
            return {
                label: expired ? "Deadline passed" : "Deadline",
                value: formatCountdown(deal.deadline),
                expired,
                color: expired ? "text-red-400" : "text-green-400",
                bgColor: expired ? "bg-red-500/10 border-red-500/30" : "bg-green-500/10 border-green-500/30",
            };
        }

        if (deal.status === DealStatus.Claimed) {
            const endTime = BigInt(Number(deal.claimTime)) + CHALLENGE_WINDOW;
            const expired = isChallengeWindowPassed(deal.claimTime, CHALLENGE_WINDOW);
            return {
                label: expired ? "Challenge window closed" : "Challenge window",
                value: formatCountdown(endTime),
                expired,
                color: expired ? "text-slate-400" : "text-yellow-400",
                bgColor: expired ? "bg-slate-500/10 border-slate-500/30" : "bg-yellow-500/10 border-yellow-500/30",
            };
        }

        return null;
    };

    const timerInfo = getTimerInfo();
    if (!timerInfo) return null;

    return (
        <div className={`rounded-lg p-3 border ${timerInfo.bgColor}`}>
            <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm">{timerInfo.label}</span>
                <span className={`font-mono font-bold ${timerInfo.color}`}>
                    {timerInfo.value}
                </span>
            </div>
        </div>
    );
}

// Countdown bar component
export function CountdownBar({
    targetTimestamp,
    totalDuration,
    label = "Time remaining"
}: {
    targetTimestamp: bigint | number;
    totalDuration: number; // in seconds
    label?: string;
}) {
    const [progress, setProgress] = useState(100);

    useEffect(() => {
        const calculateProgress = () => {
            const now = Math.floor(Date.now() / 1000);
            const target = Number(targetTimestamp);
            const remaining = target - now;

            if (remaining <= 0) {
                setProgress(0);
                return;
            }

            const pct = Math.min(100, (remaining / totalDuration) * 100);
            setProgress(pct);
        };

        calculateProgress();
        const interval = setInterval(calculateProgress, 1000);

        return () => clearInterval(interval);
    }, [targetTimestamp, totalDuration]);

    const barColor = progress > 50
        ? "bg-green-500"
        : progress > 20
            ? "bg-yellow-500"
            : "bg-red-500";

    return (
        <div className="space-y-1">
            <div className="flex justify-between text-xs">
                <span className="text-slate-400">{label}</span>
                <span className="text-slate-300">{formatCountdown(targetTimestamp)}</span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                    className={`h-full ${barColor} transition-all duration-1000 ease-linear`}
                    style={{ width: `${progress}%` }}
                />
            </div>
        </div>
    );
}
