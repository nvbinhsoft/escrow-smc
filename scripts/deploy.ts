import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  const Escrow = await ethers.getContractFactory("Escrow");
  const escrow = await Escrow.deploy();
  await escrow.waitForDeployment();

  console.log("Escrow:", await escrow.getAddress());
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
