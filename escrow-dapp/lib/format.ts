import { formatUnits, parseUnits, type Address } from "viem";

/**
 * Format token amount from wei to human-readable format
 */
export function formatTokenAmount(
    value: bigint | undefined,
    decimals: number = 18,
    maxDecimals: number = 4
): string {
    if (value === undefined || value === 0n) return "0";

    const formatted = formatUnits(value, decimals);
    const num = parseFloat(formatted);

    if (num < 0.0001 && num > 0) {
        return `< 0.0001`;
    }

    return num.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: maxDecimals,
    });
}

/**
 * Parse token amount from human-readable to wei
 */
export function parseTokenAmount(
    input: string,
    decimals: number = 18
): bigint {
    if (!input || input.trim() === "") return 0n;

    try {
        // Remove commas and trim
        const cleaned = input.replace(/,/g, "").trim();
        return parseUnits(cleaned, decimals);
    } catch {
        return 0n;
    }
}

/**
 * Shorten an Ethereum address for display
 */
export function shortAddress(address: Address | string | undefined): string {
    if (!address) return "—";
    if (address.length < 10) return address;
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

/**
 * Format timestamp to human-readable date
 */
export function formatDate(timestamp: bigint | number): string {
    const date = new Date(Number(timestamp) * 1000);
    return date.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

/**
 * Format countdown from now to target timestamp
 */
export function formatCountdown(targetTimestamp: bigint | number): string {
    const now = Math.floor(Date.now() / 1000);
    const target = Number(targetTimestamp);
    const diff = target - now;

    if (diff <= 0) return "Expired";

    const days = Math.floor(diff / (24 * 60 * 60));
    const hours = Math.floor((diff % (24 * 60 * 60)) / (60 * 60));
    const minutes = Math.floor((diff % (60 * 60)) / 60);

    if (days > 0) {
        return `${days}d ${hours}h remaining`;
    } else if (hours > 0) {
        return `${hours}h ${minutes}m remaining`;
    } else {
        return `${minutes}m remaining`;
    }
}

/**
 * Check if deadline has passed
 */
export function isDeadlinePassed(deadline: bigint | number): boolean {
    const now = Math.floor(Date.now() / 1000);
    return Number(deadline) <= now;
}

/**
 * Check if challenge window has passed
 */
export function isChallengeWindowPassed(
    claimTime: bigint | number,
    challengeWindow: bigint = 2n * 24n * 60n * 60n
): boolean {
    if (Number(claimTime) === 0) return false;
    const now = Math.floor(Date.now() / 1000);
    const end = Number(claimTime) + Number(challengeWindow);
    return now > end;
}

/**
 * Get Etherscan link for address or tx
 */
export function getExplorerLink(
    hashOrAddress: string,
    type: "address" | "tx" = "address",
    chainId: number = 11155111
): string {
    const explorers: Record<number, string> = {
        1: "https://etherscan.io",
        11155111: "https://sepolia.etherscan.io",
    };

    const base = explorers[chainId] || explorers[11155111];
    return `${base}/${type}/${hashOrAddress}`;
}

/**
 * Check if address is the zero address (ETH deal)
 */
export function isEthDeal(tokenAddress: Address | string): boolean {
    return tokenAddress === "0x0000000000000000000000000000000000000000";
}
