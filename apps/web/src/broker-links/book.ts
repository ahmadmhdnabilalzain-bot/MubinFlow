/**
 * The broker edition's book rule, screen half, for the sales desk (OB1).
 * The CRM may reach the broker edition through `broker-links` only (the
 * same door its renewal rows use), so the desk's own boundary stays as
 * it was. The pure half, for state steps, is `./book-rules`.
 */
export { AssignBox } from "../broker-book/AssignBox";
export { useBook } from "../broker-book/hook";
export { NewLeads } from "../broker-book/NewLeads";
export { W as ASSIGN_WORDS } from "../broker-book/words";
