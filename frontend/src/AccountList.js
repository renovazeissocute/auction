import React from "react";
import { Dropdown } from "react-bootstrap";

const AccountList = props => {
  const [highestBidder, connected, selectedId, accounts, formatBalance, handleAccountSelect ] = props.context;

  const isHighestBidder = acc =>
    String(acc).toLowerCase() === String(highestBidder).toLowerCase();

  return (
    <Dropdown className="mb-3">
      <Dropdown.Toggle variant="secondary" className="w-100">
        { connected && selectedId >= 0 ?  
          accounts[selectedId].account + "(" + formatBalance(accounts[selectedId].balance) + "Eth)" : 
          "Select Account"}
      </Dropdown.Toggle>
      <Dropdown.Menu>
          {accounts.map((acc, idx) => (
            <Dropdown.Item key={idx} onClick={() => handleAccountSelect(idx)}>
              <span className={isHighestBidder(acc.account) ? "text-danger": null }>
                {acc.account + "(" + formatBalance(acc.balance) + "Eth)" }
              </span>
            </Dropdown.Item>
          ))}
      </Dropdown.Menu>
    </Dropdown>
  );
};

export default AccountList;