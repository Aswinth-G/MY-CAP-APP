namespace my.bookshop;

entity Books {
  key ID : UUID;
  title  : String;
  author : String;
  price  : Decimal(9,2);
}

entity Projects {
  key ID : UUID;
  name : String;
  manager : String;
  owner : String; // employee id
  budget : Decimal(12,2);
}

entity Costs {
  key ID : UUID;
  projectID : UUID;
  description : String;
  amount : Decimal(12,2);
  incurredBy : String;
  occurredAt : Date;
}
