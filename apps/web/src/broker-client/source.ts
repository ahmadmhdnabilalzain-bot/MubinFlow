import { IN_FORCE, buildBrokerBook } from "@payroll/demo-data/broker-book";
import type { BrokerBook } from "@payroll/demo-data/broker-book";

/**
 * The only file of this module that reads the broker data package
 * (tests/unit/boundaries.test.ts allows one `source.ts` per module).
 * Everything else imports the book and its types from here.
 */
export { buildBrokerBook, IN_FORCE };
export type {
  AppInviteState, BrokerBook, BrokerClient, BrokerMessage, Claim,
  ClientDocument, ConsentRecord, InstalmentPlan, Payment, PaymentLink, Policy,
  PremiumInvoice, Vehicle,
} from "@payroll/demo-data/broker-book";
export type BookOf = BrokerBook;
