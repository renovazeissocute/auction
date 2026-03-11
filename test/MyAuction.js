const { ethers } = require("hardhat");
const { expect } = require("chai");
const Product = require("../ignition/modules/product.json");

describe("MyAuction", function () {

  let MyAuction; // contract factory
  let auction; //contract proxy object
  let owner; //contract (auction) owner address
  let bidders; //bidding participants

  const sampleidAmounts = [1, 1.2, 1.5, 1.9, 2.1]; //sample bid amount (Ethers)
  let sampleBidAmountsWei = sampleidAmounts.map(amount =>
    ethers.parseEther(amount.toString())
  ); //convert to wei

  const delay = sec => new Promise(resolve => setTimeout(resolve, sec * 1000)); //delay for "sec" seconds

  const AS = { STARTED: 0, ENDED: 1, CANCELLED: 2 }; //auction status

  beforeEach(async () => {
    MyAuction = await ethers.getContractFactory("MyAuction"); //create contract factory

    // create contract proxy object (all constructor's arguements must be used)
    auction = await MyAuction.deploy(
      Product.Brand,
      Product.SerialNumber,
      Product.Duration
    );

    // get all dummy accounts from the Hardhat ethereum simulator
    [owner, ...bidders] = await ethers.getSigners();
  });

  it("should return the information of the product", async () => {
    const [returnedBrand, returnedSerialNumber] = await auction.getProductInfo();

    expect(returnedBrand).to.equal(Product.Brand);
    expect(returnedSerialNumber).to.equal(Product.SerialNumber);
  });

  //test of bid function
  it("should make a bid", async () => {
    //expect.fail();

    //simulate bidding sequence from predefined amounts
    //เขียนให้ได้
    for (let i = 0; i < sampleBidAmountsWei.length; i++) {

      const ct = await auction.connect(bidders[i]);
      const tx = await ct.bid({ value: sampleBidAmountsWei[i] });
      const receipt = await tx.wait();

      expect(receipt.status).to.equal(1);

      const hBidAmount = await auction.highestBid();
      expect(hBidAmount).to.equal(sampleBidAmountsWei[i]);

      const bidAmount = await auction.getMyBid(bidders[i].address); //ทดสอบจำนวนที่bidไป
      expect(bidAmount).to.equal(sampleBidAmountsWei[i]);
    }
  });

  //test of end auction function
  it("should end an auction", async () => {

    for (let i = 0; i < sampleBidAmountsWei.length; i++) {
      const ct = await auction.connect(bidders[i]);
      await ct.bid({ value: sampleBidAmountsWei[i] });
    }

    const ct = await auction.connect(owner);

    const state1 = await ct.STATE();
    expect(state1).to.equal(AS.STARTED);

    const tx = await ct.endAuction();
    await tx.wait(); //wait for transaction to be mined

    const state2 = await ct.STATE();
    expect(state2).to.equal(AS.ENDED);
  });

  //test of cancel auction function
  it("should cancel an auction", async () => {
    //expect.fail();
    for (let i = 0; i < sampleBidAmountsWei.length; i++) {
      const ct = await auction.connect(bidders[i]);
      const tx = await ct.bid({ value: sampleBidAmountsWei[i] });
      const receipt = await tx.wait();
    }

    const ct = await auction.connect(owner);

    const state1 = await ct.STATE();
    expect(state1).to.equal(AS.STARTED);

    const tx = await ct.cancelAuction();
    await tx.wait(); //wait for transaction to be mined (stored on blockchain)

    const state2 = await ct.STATE();
    expect(state2).to.equal(AS.CANCELLED);
  });

  //test of make withdraw function
  it("should make withdrawals after auction has been ended", async () => {

    for (let i = 0; i < sampleBidAmountsWei.length; i++) {
      const ct = await auction.connect(bidders[i]);
      await ct.bid({ value: sampleBidAmountsWei[i] });
    }

    let _ct = await auction.connect(owner);

    const state1 = await _ct.STATE();
    expect(state1).to.equal(AS.STARTED);

    const tx = await _ct.endAuction();
    await tx.wait(); //wait for transaction to be mined

    const state2 = await _ct.STATE();
    expect(state2).to.equal(AS.ENDED);

    const highestBidder = await _ct.highestBidder();
    const highestBid = await _ct.highestBid();

    for (let i = 0; i < sampleBidAmountsWei.length; i++) {

      // check whether the current bidder is the highest bidder or not
      const ct = await auction.connect(bidders[i]);

      if (bidders[i].address !== highestBidder) {

        await expect(() =>
          ct.withdraw()
        ).to.changeEtherBalance(
          bidders[i],
          sampleBidAmountsWei[i]
        ); //คนที่ไม่ชนะการประมูลสามารถ ถอน เงิน กลับได้ หลังส้นสุดการประมูล 

      } else {

        await expect(
          ct.withdraw()
        ).to.be.revertedWith("You can not make a withdraw"); //คนที่ชนะการประมูลไม่สามารถ ถอน เงิน กลับได้ หลังส้นสุดการประมูล

      }
    }

    // owner สามารถถอนเงินได้หลังจบการประมูล
    _ct = await auction.connect(owner);

    await expect(() =>
      _ct.withdraw()
    ).to.changeEtherBalance(owner, highestBid);
  });

  //test of make withdraw function after auction cancel
  it("should make withdrawals after auction has been canceled", async () => {

    for (let i = 0; i < sampleBidAmountsWei.length; i++) {
      const ct = await auction.connect(bidders[i]);
      const tx = await ct.bid({ value: sampleBidAmountsWei[i] });
      await tx.wait();
    }

    const ct = await auction.connect(owner);
    await ct.cancelAuction();

    const highestBidder = await auction.highestBidder();

    for (let i = 0; i < sampleBidAmountsWei.length; i++) {

      // check whether the current bidder is the highest bidder or not
      const bidder = await auction.connect(bidders[i]);

      if (bidders[i].address == highestBidder) {

        await expect(() =>
          bidder.withdraw()
        ).to.changeEtherBalance(
          bidders[i],
          sampleBidAmountsWei[i]
        );

      } else {

        await expect(() =>
          bidder.withdraw()
        ).to.changeEtherBalance(
          bidders[i],
          sampleBidAmountsWei[i]
        );

      }
    }
  });

});