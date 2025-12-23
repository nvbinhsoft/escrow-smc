import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  const [buyer, seller, arbiter] = await ethers.getSigners();

  const ESCROW = process.env.ESCROW_ADDRESS!;
  const USDC = process.env.USDC_ADDRESS!;

  const escrow = await ethers.getContractAt("Escrow", ESCROW);
  const usdc = await ethers.getContractAt("MockUSDC", USDC);

  // 1 USDC with 6 decimals
  const amount = 1_000_000n;

  // mint buyer funds (Mock only)
  await (await usdc.mint(buyer.address, amount)).wait();

  const now = (await ethers.provider.getBlock("latest"))!.timestamp;
  const deadline = now + 3600; // +1 hour

  // create token deal
  await (await escrow.createDeal(
    seller.address,
    arbiter.address,
    USDC,
    deadline,
    amount
  )).wait();

  const dealId = 0n;

  // approve + depositToken
  await (await usdc.approve(ESCROW, amount)).wait();
  await (await escrow.depositToken(dealId)).wait();

  // confirm delivery (pays seller in token)
  await (await escrow.confirmDelivery(dealId)).wait();

  console.log("Seller USDC balance:", (await usdc.balanceOf(seller.address)).toString());
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
