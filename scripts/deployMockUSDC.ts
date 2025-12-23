import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  const MockUSDC = await ethers.getContractFactory("MockUSDC");
  const usdc = await MockUSDC.deploy();
  await usdc.waitForDeployment();

  console.log("MockUSDC:", await usdc.getAddress());
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
