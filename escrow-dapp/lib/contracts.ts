import escrowAbi from "@/abis/Escrow.json";
import erc20Abi from "@/abis/ERC20.json";
import { type Address } from "viem";

// Contract addresses from environment
export const ESCROW_ADDRESS = (process.env.NEXT_PUBLIC_ESCROW_ADDRESS || "0x0000000000000000000000000000000000000000") as Address;
export const USDC_ADDRESS = (process.env.NEXT_PUBLIC_USDC_ADDRESS || "0x0000000000000000000000000000000000000000") as Address;
export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as Address;

// Contract configurations for wagmi
export const escrowContract = {
    address: ESCROW_ADDRESS,
    abi: escrowAbi,
} as const;

export const getErc20Contract = (tokenAddress: Address) => ({
    address: tokenAddress,
    abi: erc20Abi,
} as const);

// Deal status enum (matches Solidity)
export enum DealStatus {
    Created = 0,
    Funded = 1,
    Released = 2,
    Refunded = 3,
    Claimed = 4,
    Disputed = 5,
}

// Decision enum for dispute resolution
export enum Decision {
    RefundBuyer = 0,
    PaySeller = 1,
    Split = 2,
}

// Status labels for UI
export const STATUS_LABELS: Record<DealStatus, string> = {
    [DealStatus.Created]: "Created",
    [DealStatus.Funded]: "Funded",
    [DealStatus.Released]: "Released",
    [DealStatus.Claimed]: "Claimed",
    [DealStatus.Disputed]: "Disputed",
    [DealStatus.Refunded]: "Refunded",
};

// Status badge classes
export const STATUS_BADGE_CLASS: Record<DealStatus, string> = {
    [DealStatus.Created]: "badge-created",
    [DealStatus.Funded]: "badge-funded",
    [DealStatus.Released]: "badge-released",
    [DealStatus.Claimed]: "badge-claimed",
    [DealStatus.Disputed]: "badge-disputed",
    [DealStatus.Refunded]: "badge-refunded",
};

// Deal type from contract
export interface Deal {
    buyer: Address;
    seller: Address;
    arbiter: Address;
    token: Address;
    amount: bigint;
    expectedAmount: bigint;
    deadline: bigint;
    claimTime: bigint;
    status: DealStatus;
}

// Challenge window constant (2 days in seconds)
export const CHALLENGE_WINDOW = 2n * 24n * 60n * 60n;
