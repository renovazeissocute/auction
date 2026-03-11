import React, { useEffect, useState }  from "react";
import { ethers } from "ethers";
import { Button, Card, Container } from "react-bootstrap";
import BiddingForm from "./BiddingForm";
import EventHistory from "./EventHistory";
import WithdrawForm from "./WithdrawForm";
import BidHistory from "./BidHistory";
import AccountList from "./AccountList";
import AuctionInfo from "./AuctionInfo";
import MessageBox from "./MessageBox";
import MyAuctionABI from "./artifacts/contracts/MyAuction.sol/MyAuction.json";


const WEB3_PROVIDER_URL = "ws://127.0.0.1:8545/";
const ContractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
const AUCTION_STATE = ["STARTED", "ENDED", "CANCELLED"];

const MyAuction = () => {
  const [provider, setProvider] = useState(null);
  const [contract, setContract] = useState(null);
  const [signer, setSigner] = useState(null);
  const [connected, setConnected] = useState(false);
  const [brand, setBrand] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [auctonState, setAuctionState] = useState("");
  const [accounts, setAccounts] = useState([]);
  const [selectedId, setSelectedId] = useState(-1);
  const [currentBid, setCurrentBid] = useState("");
  const [bidValue, setBidValue] = useState("");
  const [highestBidder, setHighestBidder] = useState("");
  const [message, setMessage] = useState("");
  const [locked, setLocked] = useState(false);
  const [cBalance, setCBalance] = useState("");
  const [bidHistory, setBidHistory] = useState([]);
  const [eventHistory, setEventHistory] = useState([]);
  const [highestBid, setHighestBid] = useState("");
  useEffect(()=> {
    let _provider;
    if(window.ethereum) {
      _provider = new ethers.BrowserProvider(window.ethereum);
    } else {
      _provider = new ethers.WebSocketProvider(WEB3_PROVIDER_URL);
    }
    console.log(_provider);
    setProvider(_provider);
  }, []);

  const connectWallet = async () => {
    let _signer;
    try {
      _signer = await provider.getSigner();
      const _contract = new ethers.Contract(ContractAddress, MyAuctionABI.abi, _signer);
      console.log(_contract);
      console.log(_signer);
      setContract(_contract);
      setSigner(_signer);
      setConnected(true);
      await getAuctionInfo(_contract);
      await updateAllAccounts();
      _contract.on("BidEvent", handleBidEvent);
      _contract.on("EndedEvent", handleEndedEvent);
      _contract.on("CancelledEvent", handleCancelledEvent);
      _contract.on("WithdrawnEvent", handleWithdrawnEvent);
    } catch (error) {
      console.log(error);
    }
  };

  // const isLocalProvider = provider => {
  //   return (provider && provider.websocket && provider.websocket.url && provider.websocket.url.startsWith(WEB3_PROVIDER_URL));
  // };

  const getAuctionInfo = async ct => {
    try {
      const [_brand, _sn ] = await ct.getProductInfo();
      setBrand(_brand);
      setSerialNumber(_sn);
      const _state = await ct.STATE();
      setAuctionState(AUCTION_STATE[_state]);
      console.log("brand", _brand, "serial number",
         _sn, "state", AUCTION_STATE[_state] );
    } catch (error) {
      
    }
  };

  const updateAllAccounts = async () => {
    const _accounts = await provider.send("eth_accounts", []);
    console.log(_accounts);
    const accountsWithBalances = await Promise.all(_accounts.map(async account => ({
      account, balance: await provider.getBalance(account)
    })));
    console.log(accountsWithBalances);
    setAccounts(accountsWithBalances);
  };

  const formatBalance = bal => Number(ethers.formatEther(bal)).toFixed(6);

  const handleAccountSelect = async idx => {
    setSelectedId(idx);
    const _signer = await provider.getSigner(accounts[idx].account);
    setSigner(_signer);
    const _myBid = await contract.getMyBid(_signer.getAddress());
    setCurrentBid(formatBalance(_myBid));
    setBidValue(formatBalance(_myBid));
  };

  const placeBid = async () => {
    if(!connected) {
      setMessage("Please connect Wallet");
      return;
    } else if (!contract) {
      setMessage("Error: Invalid contract proxy !!!");
      return;
    } else if (selectedId < 0) {
      setMessage("Please select an account!");
      return;
    } else if (isNaN(bidValue)) {
      setMessage("Please enter your bid amount in number");
      return;
    } else if (locked) {
      setMessage("Permission Denied");
      return;
    }
    setLocked(true);
    setMessage("");

    let _myBid;
    try {
      const _contract = await contract.connect(signer);
      const _bidderAddress = await signer.getAddress();
      _myBid = await _contract.getMyBid(_bidderAddress);
      let _bidValue = ethers.parseEther(bidValue) - _myBid;
      if(_bidValue <= 0) {
        setBidValue(ethers.formatEther(_myBid));
        setLocked(false);
        return;
      }
      const tx = await _contract.bid({ value: _bidValue });
      await tx.wait();
      // setLocked(false);
    } catch (error) {
      setLocked(false);
      setBidValue(ethers.formatEther(_myBid));
      console.log(error);
    }

  };
  const getTimestampStr = ts => new Date(ethers.toNumber(ts) * 1000).toLocaleString();
  const handleBidEvent = async (_bidder, _amount, _timestamp, ...args) => {
    const eventInfo = {
      name: "BidEvent",
      address: _bidder,
      amount: _amount,
      timestamp: getTimestampStr(_timestamp)
    };
    setLocked(false);
    setSelectedId(-1);
    setCurrentBid(ethers.formatEther(_amount));
    setHighestBidder(_bidder);
    setHighestBid(ethers.formatEther(_amount));
    await updateAllAccounts();
    const _cBal = formatBalance(await provider.getBalance(ContractAddress));
    setCBalance(_cBal);
    setBidHistory(prevHistory => [{bidder: _bidder, amount: _amount}, ...prevHistory]);
    setEventHistory(prevEvents => [eventInfo, ...prevEvents]);
  };

  const cancelBid = async () => {
    if(!signer) {
      setMessage("Please Select Owner Account!!!");
      return;
    }
    try {
      const _contract = await contract.connect(signer);
      const tx = await _contract.cancelAuction();
      await tx.wait();
    } catch (error) {
      console.log(error);
    }
  };

  const handleCancelledEvent = async (_message, _timestamp, ...args) => {
    const eventInfo = {
      name: "CancelledEvent",
      message : _message,
      timestamp: getTimestampStr(_timestamp)
    };
    setAuctionState("CANCELLED");
    setMessage("The auction has been cancelled!!");
    setEventHistory(prevEvents => [eventInfo, ...prevEvents]);
  };

  const endBid = async () => {
    if(!signer) {
      setMessage("Please Select Owner Account!!!");
      return;
    }
    try {
      const _contract = await contract.connect(signer);
      const tx = await _contract.endAuction();
      await tx.wait();
    } catch (error) {
      console.log(error);
    }
  };
  const handleEndedEvent = async (_message, _timestamp, ...args) => {
    const eventInfo = {
      name: "EndedEvent",
      message : _message,
      timestamp: getTimestampStr(_timestamp)
    };
    setAuctionState("ENDED");
    setMessage("The auction is ended!!");
    setEventHistory(prevEvents => [eventInfo, ...prevEvents]);
  };

  const withdrawFunds = async () => {
    if(!signer) {
      setMessage("Please Select an Account!!");
      return;
    }
    try {
      const _contract = await contract.connect(signer);
      const tx = await _contract.withdraw();
      await tx.wait();
    } catch (error) {
      console.log(error);
    }
  };
  const handleWithdrawnEvent = async (_withdrawer, _amount, _timestamp, ...args) => {
    const eventInfo = {
      name : "WithdrawnEvent",
      address: _withdrawer,
      amount: _amount,
      timestamp: getTimestampStr(_timestamp)
    };
    setSelectedId(-1);
    await updateAllAccounts();
    setMessage("Withdrawal is successful.");
    const _cBal = formatBalance(await provider.getBalance(ContractAddress));
    setCBalance(_cBal);
    setEventHistory(prevEvents => [eventInfo, ...prevEvents]);
  };

  return (
    <Container fluid className="mt-5">
      <Card className="p-4">
        <h2 className="text-center mb-4">Welcome to My Auction!</h2>
        <h5 className="text-center mb-4">
          Auction Contract  :&nbsp;
          <span className="text-info">{cBalance ? cBalance: "0.0"}&nbsp;ETH</span>
        </h5>

        {/* Auction Information */}
        <AuctionInfo context={[ brand, serialNumber, auctonState ]} />

        {/* Account List */}
        <AccountList
          context={[highestBidder, connected, selectedId, accounts, formatBalance, handleAccountSelect ]}
        />

        {/* Connect Wallet Button */}
        <Button variant={connected ? "primary" : "secondary"} 
          className="w-100 mb-3" onClick={connectWallet}>
          {connected ? "Connected" : "Connect Wallet"} 
        </Button>

        {/* Bidding Form */}
        <BiddingForm 
          context={[bidValue, setBidValue, placeBid, endBid, cancelBid, currentBid, setMessage ]}
        />
        {/* Message Box */}
        <MessageBox context={[message]} />

        {/* Withdraw Form (visible when auction is cancelled/ended) */}
        <WithdrawForm context={[withdrawFunds]}/>
        {/* Bid History */}
        <BidHistory
          context={[currentBid, highestBid, highestBidder, bidHistory, formatBalance]}
        />
        {/* Event History */}
        <EventHistory context={[eventHistory, formatBalance]} />
      </Card>
    </Container>
  );
};

export default MyAuction;
