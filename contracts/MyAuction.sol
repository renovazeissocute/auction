// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "./Auction.sol";

contract MyAuction is Auction {
    Product public myProduct;
    address payable public owner;
    address public highestBidder;
    uint public highestBid;
    uint public auctionStarted;
    uint public auctionEnded;
    AuctionState public STATE;
    
    mapping(address => uint) public bids;
    address [] public bidders;

    // Added the underscore to _durationInMinutes to match the logic below
    constructor(string memory _brand, string memory _serial, uint _durationInMinutes) {
        myProduct = Product(_brand, _serial);
        auctionStarted = block.timestamp;
        auctionEnded = auctionStarted + (_durationInMinutes * 1 minutes);
        owner = payable(msg.sender);
        STATE = AuctionState.STARTED;
    }

    modifier notAnOwner{
        require(msg.sender != owner, "Owner cannot participate in auction");
        _;
    }

    modifier onlyOwner{
        require(msg.sender == owner, "Permission denied");
        _;
    }
    function getProductInfo() override external view returns (string memory, string memory) {
        return (myProduct.Brand, myProduct.SerialNumber);
    }
    function bid() override notAnOwner() payable external{
        require(msg.value + bids[msg.sender] > highestBid, "can not make bit, please make a higher bid");
        require(msg.sender != highestBidder, "You are already the highest bidder");
        highestBidder = msg.sender;
        if(bids[msg.sender] == 0){
            bids[msg.sender] = msg.value;
            bidders.push(msg.sender);
        }else{
            bids[msg.sender] += msg.value;
        }
        highestBid = bids[msg.sender];
        emit BidEvent(msg.sender, bids[msg.sender], block.timestamp);

    }
    function getMyBid(address bidder) override public view returns (uint256) {
        return bids[bidder];
    }
    function endAuction() override onlyOwner external{
        require(STATE == AuctionState.STARTED, "only ongoing auction can be ended");
        STATE = AuctionState.ENDED;
        emit EndedEvent("This auction is over", block.timestamp);

    }
    function cancelAuction() override onlyOwner external{
        require(STATE == AuctionState.STARTED, "only ongoing auction can be cancelled");
        STATE = AuctionState.CANCELLED;
        emit CancelledEvent("This auction is cancelled", block.timestamp);
    }
    function withdraw() override external {
        uint amount;
        if(msg.sender == highestBidder) {
            require(STATE == AuctionState.CANCELLED, "You can not make a withdraw");
            amount = highestBid;

        } else if (msg.sender == owner) {
            require(STATE == AuctionState.ENDED, "Owner can not withdraw");
            amount = highestBid;
            highestBid = 0;
        } else {
            require(STATE != AuctionState.STARTED, "You can now withdraw at a moment");
            amount = bids[msg.sender];
            bids[msg.sender] = 0;
        }
        payable(msg.sender).transfer(amount);
        emit WithdrawnEvent(msg.sender, amount, block.timestamp);
 }
    function getHighestBid() override external view returns (uint256) {}
}