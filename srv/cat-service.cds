using my.bookshop as my from '../db/schema';

service CatalogService {
  entity Books as projection on my.Books;
  entity Customers as projection on my.Customers;
  entity Accounts as projection on my.Accounts;
  entity Transactions as projection on my.Transactions;
  entity Loans as projection on my.Loans;
}
