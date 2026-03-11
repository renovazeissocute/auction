import React from "react";
import { Form, Button, Row, Col, Container } from "react-bootstrap";

function BiddingForm(props) {
  const [bidValue, setBidValue, placeBid, endBid, cancelBid, currentBid, setMessage ] = props.context;
  const clearInput = () => {setBidValue(currentBid); setMessage("")};
  return (
    <Form className="mt-3">
      <Form.Group>
        <Form.Label>Bid Amount (ETH)</Form.Label>
        <Form.Control type="number" placeholder="Enter bid amount" value={bidValue}
          onChange={e => setBidValue(e.target.value)}/>
      </Form.Group>
      <Container fluid className="m-4 justify-content-center">
        <Row>
          <Col>
            <Button variant="success" onClick={placeBid}>Place Bid</Button>
          </Col>
          <Col>
            <Button variant="warning" onClick={clearInput}>Reset Bid</Button>
          </Col>
          <Col>
            <Button variant="danger" onClick={cancelBid}>Cancel Bid</Button>
          </Col>
          <Col>
            <Button variant="dark" onClick={endBid}>End Bid</Button>
          </Col>
        </Row>
      </Container>
    </Form>
  );
}

export default BiddingForm;
