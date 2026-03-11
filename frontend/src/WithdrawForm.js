import React from 'react';
import { Form, Button } from 'react-bootstrap';

const WithdrawForm = (props) => {
  const [withdrawFunds] = props.context;

  return (
    <Form className="mt-4">
      <Button variant="danger" className="w-100 mt-3" 
        onClick={withdrawFunds}>
        Withdraw Funds
      </Button>
    </Form>
  );
};

export default WithdrawForm;
