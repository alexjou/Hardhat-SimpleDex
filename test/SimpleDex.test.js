const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Tokens and SimpleDex", function () {
  let simpleDex;
  let tokenA;
  let tokenB;
  let owner;
  let user1;
  let user2;

  const initialSupply = ethers.parseEther("1000000");
  const liquidityAmountA = ethers.parseEther("10000");
  const liquidityAmountB = ethers.parseEther("20000");

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    const TokenA = await ethers.getContractFactory("TokenA");
    tokenA = await TokenA.deploy(initialSupply);
    await tokenA.waitForDeployment();

    const TokenB = await ethers.getContractFactory("TokenB");
    tokenB = await TokenB.deploy(initialSupply);
    await tokenB.waitForDeployment();

    const SimpleDex = await ethers.getContractFactory("SimpleDex");
    simpleDex = await SimpleDex.deploy(await tokenA.getAddress(), await tokenB.getAddress());
    await simpleDex.waitForDeployment();

    await tokenA.approve(await simpleDex.getAddress(), initialSupply);
    await tokenB.approve(await simpleDex.getAddress(), initialSupply);

    await tokenA.transfer(await user1.getAddress(), ethers.parseEther("50000"));
    await tokenB.transfer(await user1.getAddress(), ethers.parseEther("50000"));
    await tokenA.transfer(await user2.getAddress(), ethers.parseEther("50000"));
    await tokenB.transfer(await user2.getAddress(), ethers.parseEther("50000"));

    await tokenA.connect(user1).approve(await simpleDex.getAddress(), ethers.parseEther("50000"));
    await tokenB.connect(user1).approve(await simpleDex.getAddress(), ethers.parseEther("50000"));
    await tokenA.connect(user2).approve(await simpleDex.getAddress(), ethers.parseEther("50000"));
    await tokenB.connect(user2).approve(await simpleDex.getAddress(), ethers.parseEther("50000"));
  });

  describe("TokenA", function () {
    it("Should allow any user to mint new tokens", async function () {
      const mintAmount = ethers.parseEther("1000");
      const initialBalance = await tokenA.balanceOf(await user1.getAddress());

      await tokenA.connect(user1).mint(await user1.getAddress(), mintAmount);

      const finalBalance = await tokenA.balanceOf(await user1.getAddress());
      expect(finalBalance).to.equal(initialBalance + mintAmount);
    });

    it("Should allow any user to burn their tokens", async function () {
      const burnAmount = ethers.parseEther("1000");
      const initialBalance = await tokenA.balanceOf(await user1.getAddress());

      await tokenA.connect(user1).burn(burnAmount);

      const finalBalance = await tokenA.balanceOf(await user1.getAddress());
      expect(finalBalance).to.equal(initialBalance - burnAmount);
    });

    it("Should have the correct name and symbol", async function () {
      expect(await tokenA.name()).to.equal("TokenA");
      expect(await tokenA.symbol()).to.equal("TKA");
    });

    it("Should have the correct initial supply", async function () {
      expect(await tokenA.totalSupply()).to.equal(initialSupply);
    });

    it("Should allow transfers between accounts", async function () {
      const transferAmount = ethers.parseEther("5000");
      const initialSenderBalance = await tokenA.balanceOf(await user1.getAddress());
      const initialReceiverBalance = await tokenA.balanceOf(await user2.getAddress());

      await tokenA.connect(user1).transfer(await user2.getAddress(), transferAmount);

      const finalSenderBalance = await tokenA.balanceOf(await user1.getAddress());
      const finalReceiverBalance = await tokenA.balanceOf(await user2.getAddress());

      expect(finalSenderBalance).to.equal(initialSenderBalance - transferAmount);
      expect(finalReceiverBalance).to.equal(initialReceiverBalance + transferAmount);
    });

    it("Should fail when burning more tokens than the user has", async function () {
      const userBalance = await tokenA.balanceOf(await user1.getAddress());
      const excessBurnAmount = userBalance + ethers.parseEther("1");

      await expect(
        tokenA.connect(user1).burn(excessBurnAmount)
      ).to.be.reverted;
    });

    it("Should correctly update total supply after mint and burn", async function () {
      const initialTotalSupply = await tokenA.totalSupply();
      const mintAmount = ethers.parseEther("5000");

      await tokenA.connect(user1).mint(await user1.getAddress(), mintAmount);

      let updatedTotalSupply = await tokenA.totalSupply();
      expect(updatedTotalSupply).to.equal(initialTotalSupply + mintAmount);

      const burnAmount = ethers.parseEther("2000");
      await tokenA.connect(user1).burn(burnAmount);

      updatedTotalSupply = await tokenA.totalSupply();
      expect(updatedTotalSupply).to.equal(initialTotalSupply + mintAmount - burnAmount);
    });

    it("Should allow approval and transfers by third parties (allowance)", async function () {
      const approvalAmount = ethers.parseEther("1000");
      await tokenA.connect(user1).approve(await user2.getAddress(), approvalAmount);

      expect(await tokenA.allowance(await user1.getAddress(), await user2.getAddress())).to.equal(approvalAmount);

      const transferAmount = ethers.parseEther("500");
      const initialSenderBalance = await tokenA.balanceOf(await user1.getAddress());
      const initialReceiverBalance = await tokenA.balanceOf(await owner.getAddress());

      await tokenA.connect(user2).transferFrom(
        await user1.getAddress(),
        await owner.getAddress(),
        transferAmount
      );

      const finalSenderBalance = await tokenA.balanceOf(await user1.getAddress());
      const finalReceiverBalance = await tokenA.balanceOf(await owner.getAddress());

      expect(finalSenderBalance).to.equal(initialSenderBalance - transferAmount);
      expect(finalReceiverBalance).to.equal(initialReceiverBalance + transferAmount);
      expect(await tokenA.allowance(await user1.getAddress(), await user2.getAddress())).to.equal(approvalAmount - transferAmount);
    });

    it("Should fail when transferring more than the allowed allowance", async function () {
      const approvalAmount = ethers.parseEther("1000");
      await tokenA.connect(user1).approve(await user2.getAddress(), approvalAmount);

      const excessAmount = approvalAmount + ethers.parseEther("1");

      await expect(
        tokenA.connect(user2).transferFrom(
          await user1.getAddress(),
          await owner.getAddress(),
          excessAmount
        )
      ).to.be.reverted;
    });
  });

  describe("TokenB", function () {
    it("Should allow any user to mint new tokens", async function () {
      const mintAmount = ethers.parseEther("1000");
      const initialBalance = await tokenB.balanceOf(await user1.getAddress());

      await tokenB.connect(user1).mint(await user1.getAddress(), mintAmount);

      const finalBalance = await tokenB.balanceOf(await user1.getAddress());
      expect(finalBalance).to.equal(initialBalance + mintAmount);
    });

    it("Should allow any user to burn their tokens", async function () {
      const burnAmount = ethers.parseEther("1000");
      const initialBalance = await tokenB.balanceOf(await user1.getAddress());

      await tokenB.connect(user1).burn(burnAmount);

      const finalBalance = await tokenB.balanceOf(await user1.getAddress());
      expect(finalBalance).to.equal(initialBalance - burnAmount);
    });

    it("Should have the correct name and symbol", async function () {
      expect(await tokenB.name()).to.equal("TokenB");
      expect(await tokenB.symbol()).to.equal("TKB");
    });

    it("Should have the correct initial supply", async function () {
      expect(await tokenB.totalSupply()).to.equal(initialSupply);
    });

    it("Should allow transfers between accounts", async function () {
      const transferAmount = ethers.parseEther("5000");
      const initialSenderBalance = await tokenB.balanceOf(await user1.getAddress());
      const initialReceiverBalance = await tokenB.balanceOf(await user2.getAddress());

      await tokenB.connect(user1).transfer(await user2.getAddress(), transferAmount);

      const finalSenderBalance = await tokenB.balanceOf(await user1.getAddress());
      const finalReceiverBalance = await tokenB.balanceOf(await user2.getAddress());

      expect(finalSenderBalance).to.equal(initialSenderBalance - transferAmount);
      expect(finalReceiverBalance).to.equal(initialReceiverBalance + transferAmount);
    });

    it("Should fail when burning more tokens than the user has", async function () {
      const userBalance = await tokenB.balanceOf(await user1.getAddress());
      const excessBurnAmount = userBalance + ethers.parseEther("1");

      await expect(
        tokenB.connect(user1).burn(excessBurnAmount)
      ).to.be.reverted;
    });

    it("Should correctly update total supply after mint and burn", async function () {
      const initialTotalSupply = await tokenB.totalSupply();
      const mintAmount = ethers.parseEther("5000");

      await tokenB.connect(user1).mint(await user1.getAddress(), mintAmount);

      let updatedTotalSupply = await tokenB.totalSupply();
      expect(updatedTotalSupply).to.equal(initialTotalSupply + mintAmount);

      const burnAmount = ethers.parseEther("2000");
      await tokenB.connect(user1).burn(burnAmount);

      updatedTotalSupply = await tokenB.totalSupply();
      expect(updatedTotalSupply).to.equal(initialTotalSupply + mintAmount - burnAmount);
    });

    it("Should allow approval and transfers by third parties (allowance)", async function () {
      const approvalAmount = ethers.parseEther("1000");
      await tokenB.connect(user1).approve(await user2.getAddress(), approvalAmount);

      expect(await tokenB.allowance(await user1.getAddress(), await user2.getAddress())).to.equal(approvalAmount);

      const transferAmount = ethers.parseEther("500");
      const initialSenderBalance = await tokenB.balanceOf(await user1.getAddress());
      const initialReceiverBalance = await tokenB.balanceOf(await owner.getAddress());

      await tokenB.connect(user2).transferFrom(
        await user1.getAddress(),
        await owner.getAddress(),
        transferAmount
      );

      const finalSenderBalance = await tokenB.balanceOf(await user1.getAddress());
      const finalReceiverBalance = await tokenB.balanceOf(await owner.getAddress());

      expect(finalSenderBalance).to.equal(initialSenderBalance - transferAmount);
      expect(finalReceiverBalance).to.equal(initialReceiverBalance + transferAmount);
      expect(await tokenB.allowance(await user1.getAddress(), await user2.getAddress())).to.equal(approvalAmount - transferAmount);
    });

    it("Should fail when transferring more than the allowed allowance", async function () {
      const approvalAmount = ethers.parseEther("1000");
      await tokenB.connect(user1).approve(await user2.getAddress(), approvalAmount);

      const excessAmount = approvalAmount + ethers.parseEther("1");

      await expect(
        tokenB.connect(user2).transferFrom(
          await user1.getAddress(),
          await owner.getAddress(),
          excessAmount
        )
      ).to.be.reverted;
    });
  });

  describe("SimpleDex", function () {
    describe("Deployment", function () {
      it("Should set token addresses correctly", async function () {
        expect(await simpleDex.tokenA()).to.equal(await tokenA.getAddress());
        expect(await simpleDex.tokenB()).to.equal(await tokenB.getAddress());
      });

      it("Should set the owner correctly", async function () {
        expect(await simpleDex.owner()).to.equal(await owner.getAddress());
      });
    });

    describe("Adding Liquidity", function () {
      it("Should allow the owner to add liquidity", async function () {
        await expect(simpleDex.addLiquidity(liquidityAmountA, liquidityAmountB))
          .to.emit(simpleDex, "LiquidityAdded")
          .withArgs(await owner.getAddress(), liquidityAmountA, liquidityAmountB);

        expect(await simpleDex.reserveA()).to.equal(liquidityAmountA);
        expect(await simpleDex.reserveB()).to.equal(liquidityAmountB);
      });

      it("Should fail if not called by the owner", async function () {
        await expect(
          simpleDex.connect(user1).addLiquidity(liquidityAmountA, liquidityAmountB)
        ).to.be.revertedWith("Only owner can call this function");
      });

      it("Should fail if amounts are zero", async function () {
        await expect(
          simpleDex.addLiquidity(0, liquidityAmountB)
        ).to.be.revertedWith("Amounts must be greater than 0");

        await expect(
          simpleDex.addLiquidity(liquidityAmountA, 0)
        ).to.be.revertedWith("Amounts must be greater than 0");
      });

      it("Should fail if approval is insufficient", async function () {
        await tokenA.approve(await simpleDex.getAddress(), 0);

        await expect(
          simpleDex.addLiquidity(liquidityAmountA, liquidityAmountB)
        ).to.be.revertedWith("Insufficient TokenA allowance");

        await tokenA.approve(await simpleDex.getAddress(), initialSupply);
        await tokenB.approve(await simpleDex.getAddress(), 0);

        await expect(
          simpleDex.addLiquidity(liquidityAmountA, liquidityAmountB)
        ).to.be.revertedWith("Insufficient TokenB allowance");
      });
    });

    describe("Removing Liquidity", function () {
      beforeEach(async function () {
        await simpleDex.addLiquidity(liquidityAmountA, liquidityAmountB);
      });

      it("Should allow the owner to remove liquidity", async function () {
        const amountAToRemove = ethers.parseEther("5000");
        const amountBToRemove = ethers.parseEther("10000");

        await expect(simpleDex.removeLiquidity(amountAToRemove, amountBToRemove))
          .to.emit(simpleDex, "LiquidityRemoved")
          .withArgs(await owner.getAddress(), amountAToRemove, amountBToRemove);

        expect(await simpleDex.reserveA()).to.equal(liquidityAmountA - amountAToRemove);
        expect(await simpleDex.reserveB()).to.equal(liquidityAmountB - amountBToRemove);
      });

      it("Should fail if not called by the owner", async function () {
        await expect(
          simpleDex.connect(user1).removeLiquidity(ethers.parseEther("1000"), ethers.parseEther("2000"))
        ).to.be.revertedWith("Only owner can call this function");
      });

      it("Should fail when trying to remove more than the reserves", async function () {
        const excessAmountA = liquidityAmountA + ethers.parseEther("1");
        const excessAmountB = liquidityAmountB + ethers.parseEther("1");

        await expect(
          simpleDex.removeLiquidity(excessAmountA, liquidityAmountB)
        ).to.be.revertedWith("Insufficient TokenA reserves");

        await expect(
          simpleDex.removeLiquidity(liquidityAmountA, excessAmountB)
        ).to.be.revertedWith("Insufficient TokenB reserves");
      });
    });

    describe("Token Swaps", function () {
      beforeEach(async function () {
        await simpleDex.addLiquidity(liquidityAmountA, liquidityAmountB);
      });

      it("Should allow swapping TokenA for TokenB", async function () {
        const amountAIn = ethers.parseEther("1000");

        const expectedBOut = amountAIn * liquidityAmountB / (liquidityAmountA + amountAIn);

        await expect(simpleDex.connect(user1).swapAforB(amountAIn))
          .to.emit(simpleDex, "SwappedAforB")
          .withArgs(await user1.getAddress(), amountAIn, expectedBOut);

        expect(await simpleDex.reserveA()).to.equal(liquidityAmountA + amountAIn);
        expect(await simpleDex.reserveB()).to.equal(liquidityAmountB - expectedBOut);
      });

      it("Should allow swapping TokenB for TokenA", async function () {
        const amountBIn = ethers.parseEther("2000");

        const expectedAOut = amountBIn * liquidityAmountA / (liquidityAmountB + amountBIn);

        await expect(simpleDex.connect(user1).swapBforA(amountBIn))
          .to.emit(simpleDex, "SwappedBforA")
          .withArgs(await user1.getAddress(), amountBIn, expectedAOut);

        expect(await simpleDex.reserveA()).to.equal(liquidityAmountA - expectedAOut);
        expect(await simpleDex.reserveB()).to.equal(liquidityAmountB + amountBIn);
      });

      it("Should fail if user has insufficient balance", async function () {
        const user1Balance = await tokenA.balanceOf(await user1.getAddress());
        await tokenA.connect(user1).transfer(await user2.getAddress(), user1Balance);

        await expect(
          simpleDex.connect(user1).swapAforB(ethers.parseEther("1000"))
        ).to.be.revertedWith("Insufficient TokenA balance");
      });

      it("Should fail if there is insufficient liquidity", async function () {
        await simpleDex.removeLiquidity(liquidityAmountA, liquidityAmountB);

        await expect(
          simpleDex.connect(user1).swapAforB(ethers.parseEther("1000"))
        ).to.be.revertedWith("Insufficient liquidity");

        await expect(
          simpleDex.connect(user1).swapBforA(ethers.parseEther("1000"))
        ).to.be.revertedWith("Insufficient liquidity");
      });

      it("Should fail if input amount is zero", async function () {
        await expect(
          simpleDex.connect(user1).swapAforB(0)
        ).to.be.revertedWith("Amount must be greater than 0");

        await expect(
          simpleDex.connect(user1).swapBforA(0)
        ).to.be.revertedWith("Amount must be greater than 0");
      });

      it("Should fail if approval is insufficient", async function () {
        await tokenA.connect(user1).approve(await simpleDex.getAddress(), 0);
        await tokenB.connect(user1).approve(await simpleDex.getAddress(), 0);

        await expect(
          simpleDex.connect(user1).swapAforB(ethers.parseEther("1000"))
        ).to.be.revertedWith("Insufficient TokenA allowance");

        await expect(
          simpleDex.connect(user1).swapBforA(ethers.parseEther("1000"))
        ).to.be.revertedWith("Insufficient TokenB allowance");
      });
    });
  });

  describe("Prices", function () {
    beforeEach(async function () {
      await simpleDex.addLiquidity(liquidityAmountA, liquidityAmountB);
    });

    it("Should return the correct price for TokenA", async function () {
      const tokenAPrice = await simpleDex.getPrice(await tokenA.getAddress());

      const expectedPrice = (liquidityAmountB * ethers.parseEther("1")) / liquidityAmountA;

      expect(tokenAPrice).to.equal(expectedPrice);
    });

    it("Should return the correct price for TokenB", async function () {
      const tokenBPrice = await simpleDex.getPrice(await tokenB.getAddress());

      const expectedPrice = (liquidityAmountA * ethers.parseEther("1")) / liquidityAmountB;

      expect(tokenBPrice).to.equal(expectedPrice);
    });

    it("Should fail if token address is invalid", async function () {
      await expect(
        simpleDex.getPrice(await owner.getAddress())
      ).to.be.revertedWith("Invalid token address");
    });

    it("Should fail if there is no liquidity", async function () {
      await simpleDex.removeLiquidity(liquidityAmountA, liquidityAmountB);

      await expect(
        simpleDex.getPrice(await tokenA.getAddress())
      ).to.be.revertedWith("No liquidity");
    });
  });

  describe("Additional Branch Tests", function () {
    it("Should fail when creating SimpleDex with invalid token addresses", async function () {
      const SimpleDex = await ethers.getContractFactory("SimpleDex");

      await expect(
        SimpleDex.deploy(ethers.ZeroAddress, await tokenB.getAddress())
      ).to.be.revertedWith("TokenA address cannot be zero");

      await expect(
        SimpleDex.deploy(await tokenA.getAddress(), ethers.ZeroAddress)
      ).to.be.revertedWith("TokenB address cannot be zero");

      await expect(
        SimpleDex.deploy(await tokenA.getAddress(), await tokenA.getAddress())
      ).to.be.revertedWith("Tokens must be different");
    });

    it("Should test transfer paths in addLiquidity", async function () {
      await simpleDex.addLiquidity(ethers.parseEther("100"), ethers.parseEther("200"));

      expect(await simpleDex.reserveA()).to.equal(ethers.parseEther("100"));
      expect(await simpleDex.reserveB()).to.equal(ethers.parseEther("200"));
    });

    it("Should test transfer paths in removeLiquidity", async function () {
      await simpleDex.addLiquidity(ethers.parseEther("1000"), ethers.parseEther("2000"));
      await simpleDex.removeLiquidity(ethers.parseEther("500"), ethers.parseEther("1000"));

      expect(await simpleDex.reserveA()).to.equal(ethers.parseEther("500"));
      expect(await simpleDex.reserveB()).to.equal(ethers.parseEther("1000"));
    });

    it("Should test transfer paths in swapAforB and swapBforA", async function () {
      await simpleDex.addLiquidity(ethers.parseEther("10000"), ethers.parseEther("10000"));

      const amountAIn = ethers.parseEther("100");
      await simpleDex.connect(user1).swapAforB(amountAIn);

      const amountBIn = ethers.parseEther("100");
      await simpleDex.connect(user1).swapBforA(amountBIn);

      expect(await simpleDex.reserveA()).to.not.equal(ethers.parseEther("10000"));
      expect(await simpleDex.reserveB()).to.not.equal(ethers.parseEther("10000"));
    });


    it("Should test when swap output is zero", async function () {
      const currentReserveA = await simpleDex.reserveA();
      const currentReserveB = await simpleDex.reserveB();

      if (currentReserveA > 0 && currentReserveB > 0) {
        await simpleDex.removeLiquidity(currentReserveA, currentReserveB);
      }

      const largeAmount = ethers.parseEther("100");
      const smallAmount = ethers.parseEther("1");

      await tokenA.approve(await simpleDex.getAddress(), largeAmount);
      await tokenB.approve(await simpleDex.getAddress(), smallAmount);
      await simpleDex.addLiquidity(largeAmount, smallAmount);

      const microAmount = 1n;
      await tokenA.mint(await user1.getAddress(), microAmount);
      await tokenA.connect(user1).approve(await simpleDex.getAddress(), microAmount);

      await expect(
        simpleDex.connect(user1).swapAforB(microAmount)
      ).to.be.revertedWith("Insufficient output amount");
    });

    it("Should test when token transfer fails", async function () {
      const currentReserveA = await simpleDex.reserveA();
      const currentReserveB = await simpleDex.reserveB();

      if (currentReserveA > 0 && currentReserveB > 0) {
        await simpleDex.removeLiquidity(currentReserveA, currentReserveB);
      }

      await simpleDex.addLiquidity(ethers.parseEther("10"), ethers.parseEther("10"));

      const user1BalanceA = await tokenA.balanceOf(await user1.getAddress());
      if (user1BalanceA > 0) {
        await tokenA.connect(user1).transfer(await owner.getAddress(), user1BalanceA);
      }

      const swapAmount = ethers.parseEther("5");
      await tokenA.connect(user1).approve(await simpleDex.getAddress(), swapAmount);

      await expect(
        simpleDex.connect(user1).swapAforB(swapAmount)
      ).to.be.revertedWith("Insufficient TokenA balance");

      await tokenA.mint(await user1.getAddress(), swapAmount);
      await tokenA.connect(user1).approve(await simpleDex.getAddress(), 0);

      await expect(
        simpleDex.connect(user1).swapAforB(swapAmount)
      ).to.be.revertedWith("Insufficient TokenA allowance");
    });

    it("Should test overflow in getAmountOut function", async function () {
      const currentReserveA = await simpleDex.reserveA();
      const currentReserveB = await simpleDex.reserveB();

      if (currentReserveA > 0 && currentReserveB > 0) {
        await simpleDex.removeLiquidity(currentReserveA, currentReserveB);
      }

      await simpleDex.addLiquidity(ethers.parseEther("1"), ethers.parseEther("1"));

      const tinyAmount = 1n;
      await tokenA.connect(user1).approve(await simpleDex.getAddress(), tinyAmount);

      await expect(
        simpleDex.connect(user1).swapAforB(tinyAmount)
      ).to.be.revertedWith("Insufficient output amount");
    });

    it("Should test requires in internal functions", async function () {
      await expect(
        simpleDex.connect(user1).swapAforB(0)
      ).to.be.revertedWith("Amount must be greater than 0");

      const currentReserveA = await simpleDex.reserveA();
      const currentReserveB = await simpleDex.reserveB();

      if (currentReserveA > 0 && currentReserveB > 0) {
        await simpleDex.removeLiquidity(currentReserveA, currentReserveB);
      }

      await expect(
        simpleDex.connect(user1).swapAforB(ethers.parseEther("100"))
      ).to.be.revertedWith("Insufficient liquidity");

      await expect(
        simpleDex.connect(user1).swapAforB(ethers.parseEther("100"))
      ).to.be.revertedWith("Insufficient liquidity");

      await simpleDex.addLiquidity(ethers.parseEther("1"), ethers.parseEther("1"));

      await tokenB.mint(await user1.getAddress(), ethers.parseEther("100"));
      await tokenB.connect(user1).approve(await simpleDex.getAddress(), ethers.parseEther("100"));

      await expect(
        simpleDex.connect(user1).swapBforA(1n)
      ).to.be.revertedWith("Insufficient output amount");
    });
  });
});
