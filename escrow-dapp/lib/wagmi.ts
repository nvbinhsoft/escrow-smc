"use client";

import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { sepolia } from "wagmi/chains";

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "placeholder";

export const config = getDefaultConfig({
    appName: "Escrow DApp",
    projectId,
    chains: [sepolia],
    ssr: true,
});
