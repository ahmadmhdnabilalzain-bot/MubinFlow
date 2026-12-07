/**
 * The one file of this module that reads the broker data package (the
 * boundary test lists it by name, as it lists commissions/source.ts).
 * Everything else in the module imports the data from here.
 */
export { addDays, buildBrokerBook, diffDays, vatOf } from
  "@payroll/demo-data/broker-book";
export type { BrokerBook, Instalment, Payment, Policy, PremiumInvoice }
  from
  "@payroll/demo-data/broker-book";
