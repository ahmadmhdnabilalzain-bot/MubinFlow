import {
  buildBrokerBook, clientBalance, STAFF_SLOTS, type BrokerBook,
}
  from "@payroll/demo-data/broker-book";

/**
 * The only file of this module that imports the broker data set (the
 * boundaries test lists it). Everything else reads through here, so the
 * data's own paths never spread. Types are re-exported for the pure
 * model beside it.
 */
export type {
  AgeBand, BrokerBook, BrokerClient, BrokerMessage, Channel, Claim,
  ClientDocument, ConsentPurpose, ConsentRecord, Fleet, GroupMember,
  Household, Insurer, Policy, PolicyKind, PremiumInvoice, Quote, Vehicle,
} from "@payroll/demo-data/broker-book";
export type { DueItem } from "@payroll/demo-data/broker-book";
export { clientBalance, STAFF_SLOTS };

let built: BrokerBook | null = null;

/** The broker book, built once per page load (pure and deterministic,
 * never read from the story; see state.reviewed.ts). */
export function brokerBook(): BrokerBook {
  built ??= buildBrokerBook();
  return built;
}
