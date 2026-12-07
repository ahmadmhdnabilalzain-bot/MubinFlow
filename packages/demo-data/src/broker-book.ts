/**
 * One import path for the broker data set and the few pure helpers the
 * web app reads with it (the web app's boundary test allows one path
 * segment after the package name). Re-exports only: no data here.
 */
export { buildBrokerBook } from "./broker/book";
export { addDays, diffDays } from "./broker/dates";
export { vatOf } from "./broker/util";
export type {
  BrokerBook, Instalment, Policy, PremiumInvoice,
} from "./broker/types";
