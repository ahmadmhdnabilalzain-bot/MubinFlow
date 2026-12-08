import { buildBrokerBook } from "@payroll/demo-data/broker-book";
import type {
  BrokerBook,
  BrokerClient,
  BrokerLine,
  CommissionLine,
  Claim,
  InsurerStatement,
  IsoDate,
  Opportunity,
  Policy,
  PolicyKind,
  PremiumInvoice,
} from "@payroll/demo-data/broker/types";

/**
 * The module's data: the one file that imports the broker data set
 * (the boundaries test lists it). Everything else in this folder reads
 * the book through the types and the book value handed over here, so a
 * change in the data set touches this file and the model only.
 */
export type {
  BrokerBook, BrokerClient, BrokerLine, CommissionLine, Claim,
  InsurerStatement, IsoDate, Opportunity, Policy, PolicyKind,
  PremiumInvoice,
};
export {
  addDays, diffDays, monthOf, ageOn,
} from "@payroll/demo-data/broker/dates";

/**
 * The book, built fresh on each call (pure and deterministic). The
 * screen keeps its own copy with `useMemo`; nothing is held at module
 * level, so there is no module state to register.
 */
export const brokerBook = (): BrokerBook => buildBrokerBook();
