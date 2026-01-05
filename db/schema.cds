namespace my.bookshop;

entity Books {
  key ID : UUID;
  title  : String;
  author : String;
  price  : Decimal(9,2);
}

entity Customers {
  key ID : String;
  name : String;
  email : String;
}

entity Accounts {
  key ID : String;
  customerID : String;
  type : String; // checking/savings
  balance : Decimal(12,2);
}

entity Transactions {
  key ID : String;
  accountID : String;
  type : String; // DEPOSIT | WITHDRAW
  amount : Decimal(12,2);
  ![by] : String;
  occurredAt : Date;
}

entity Loans {
  key ID : String;
  customerID : String;
  amount : Decimal(12,2);
  status : String; // PENDING | APPROVED | DECLINED
  requestedAt : Date;
}
