import React from "react";
import { Card, ListGroup } from "react-bootstrap";

function EventHistory(props) {
  const [eventHistory, formatBalance] = props.context;
  const processEvents = e => {
    let output = "";
    switch(e.name) {
      case "BidEvent":
        output = "Bidder(" + e.address + "), " +
        (e.amount ? "Amount:(" + formatBalance(e.amount) + ") ETH" : "") +
        ", Timestamp(" + e.timestamp + ")";
        break;
      case "EndedEvent":
      case "CancelledEvent":
        output = "Message(" + e.message + "), " +
        ", Timestamp(" + e.timestamp + ")";
        break;
      case "WithdrawnEvent":
        output = "Withdrawer(" + e.address + "), " +
        (e.amount ? "Amount:(" + formatBalance(e.amount) + ") ETH" : "") +
        ", Timestamp(" + e.timestamp + ")";
        break;
      default: break;
    }
    return output;
  };
  
  return (
    <div className="mt-5">
      <Card className="p-3">
        <h4>Event History</h4>
        <ListGroup variant="flush">
          {eventHistory && Array.isArray(eventHistory) && eventHistory.length > 0 ? 
            eventHistory.map((e, index) => (
            <ListGroup.Item key={index}>
              <span><strong>[{e.name}]&nbsp;-&nbsp;</strong> {processEvents(e)}</span>
            </ListGroup.Item>)) : null }
        </ListGroup>
      </Card>
    </div>
  );
}

export default EventHistory;
