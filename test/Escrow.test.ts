import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.connect();

describe("Escrow", function () {
    async function deployFixture() {
        const [buyer, seller, arbiter, other] = await ethers.getSigners();

        const Escrow = await ethers.getContractFactory("Escrow");
        const escrow = await Escrow.deploy();
        await escrow.waitForDeployment();

        return { escrow, buyer, seller, arbiter, other };
    }

    it("ETH deal: createDeal stores fields and status=Created", async () => {
        const { escrow, buyer, seller, arbiter } = await deployFixture();

        const now = (await ethers.provider.getBlock("latest"))!.timestamp;
        const deadline = now + 3600;
        const amount = ethers.parseEther("1");

        await (await escrow.connect(buyer).createDeal(
            seller.address,
            arbiter.address,
            ethers.ZeroAddress, // ETH deal
            deadline,
            amount
        )).wait();

        const d = await escrow.deals(0);
        expect(d.buyer).to.equal(buyer.address);
        expect(d.seller).to.equal(seller.address);
        expect(d.arbiter).to.equal(arbiter.address);
        expect(d.token).to.equal(ethers.ZeroAddress);
        expect(d.expectedAmount).to.equal(amount);
        expect(d.status).to.equal(0); // Created
    });

    it("ETH deal: deposit requires exact expectedAmount and moves to Funded", async () => {
        const { escrow, buyer, seller, arbiter } = await deployFixture();

        const now = (await ethers.provider.getBlock("latest"))!.timestamp;
        const deadline = now + 3600;
        const amount = ethers.parseEther("1");

        await escrow.connect(buyer).createDeal(seller.address, arbiter.address, ethers.ZeroAddress, deadline, amount);

        await expect(
            escrow.connect(buyer).deposit(0, { value: ethers.parseEther("0.5") })
        ).to.be.revertedWith("Wrong amount");

        await expect(escrow.connect(buyer).deposit(0, { value: amount }))
            .to.emit(escrow, "Deposited")
            .withArgs(0, amount);

        const d = await escrow.deals(0);
        expect(d.status).to.equal(1); // Funded
        expect(d.amount).to.equal(amount);
    });

    it("ETH deal: buyer confirmDelivery pays seller and marks Released", async () => {
        const { escrow, buyer, seller, arbiter } = await deployFixture();

        const now = (await ethers.provider.getBlock("latest"))!.timestamp;
        const deadline = now + 3600;
        const amount = ethers.parseEther("1");

        await escrow.connect(buyer).createDeal(seller.address, arbiter.address, ethers.ZeroAddress, deadline, amount);
        await escrow.connect(buyer).deposit(0, { value: amount });

        const before = await ethers.provider.getBalance(seller.address);
        await (await escrow.connect(buyer).confirmDelivery(0)).wait();
        const after = await ethers.provider.getBalance(seller.address);

        expect(after - before).to.equal(amount);

        const d = await escrow.deals(0);
        expect(d.status).to.equal(2); // Released
        expect(d.amount).to.equal(0);
    });

    it("Dispute: sellerClaim -> buyer challenge -> arbiter PaySeller", async () => {
        const { escrow, buyer, seller, arbiter } = await deployFixture();

        const block = await ethers.provider.getBlock("latest");
        const deadline = block!.timestamp + 3600;
        const amount = ethers.parseEther("1");

        await escrow.connect(buyer).createDeal(seller.address, arbiter.address, ethers.ZeroAddress, deadline, amount);
        await escrow.connect(buyer).deposit(0, { value: amount });

        // past deadline -> seller claim
        await ethers.provider.send("evm_increaseTime", [3601]);
        await ethers.provider.send("evm_mine", []);

        await escrow.connect(seller).sellerClaim(0);
        await escrow.connect(buyer).challengeClaim(0);

        const before = await ethers.provider.getBalance(seller.address);

        // Decision.PaySeller = 1
        await expect(escrow.connect(arbiter).resolveDispute(0, 1, 0))
            .to.emit(escrow, "DisputeResolved");

        const after = await ethers.provider.getBalance(seller.address);
        expect(after - before).to.equal(amount);

        const d = await escrow.deals(0);
        expect(d.amount).to.equal(0);
        expect([2, 3]).to.include(Number(d.status)); // Released or Refunded (PaySeller -> Released)
    });

    it("ERC-20 deal: approve + depositToken + confirmDelivery pays seller in token", async () => {
        const { escrow, buyer, seller, arbiter } = await deployFixture();

        const MockUSDC = await ethers.getContractFactory("MockUSDC");
        const usdc = await MockUSDC.deploy();
        await usdc.waitForDeployment();
        const usdcAddr = await usdc.getAddress();

        const block = await ethers.provider.getBlock("latest");
        const deadline = block!.timestamp + 3600;

        const amount = 1_000_000n; // 1.0 USDC with 6 decimals

        // mint buyer some USDC
        await usdc.mint(buyer.address, amount);

        // create token deal
        await escrow.connect(buyer).createDeal(seller.address, arbiter.address, usdcAddr, deadline, amount);

        // approve escrow to spend
        await usdc.connect(buyer).approve(await escrow.getAddress(), amount);

        // deposit tokens
        await expect(escrow.connect(buyer).depositToken(0))
            .to.emit(escrow, "Deposited")
            .withArgs(0, amount);

        // confirm delivery -> seller receives tokens
        await escrow.connect(buyer).confirmDelivery(0);

        expect(await usdc.balanceOf(seller.address)).to.equal(amount);

        const d = await escrow.deals(0);
        expect(d.status).to.equal(2); // Released
        expect(d.amount).to.equal(0);
    });
});
