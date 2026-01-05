using my.bookshop as my from '../db/schema';

service CatalogService {
  entity Books as projection on my.Books;
  entity Projects as projection on my.Projects;
  entity Costs as projection on my.Costs;
}
