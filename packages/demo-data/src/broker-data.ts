/**
 * The broker data set behind ONE path segment, so the web app's single
 * adapter can import it (`@payroll/demo-data/broker-data`; the web
 * boundary test allows one segment after the package). The set itself
 * and its types live in ./broker (session F0b); nothing is added here.
 */
export { buildBrokerBook } from "./broker/book";
export { BROKER_TODAY, IN_FORCE } from "./broker/types";
export type {
  BrokerBook, BrokerClient, BrokerStage, Household, Insurer, Opportunity,
  Policy, Quote, QuoteOption, StaffSlot, Vehicle,
} from "./broker/types";
export { INSURERS } from "./broker/reference";
