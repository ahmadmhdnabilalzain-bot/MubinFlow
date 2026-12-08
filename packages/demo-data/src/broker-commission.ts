/**
 * The broker data the commission module reads (W9a), on one import path:
 * `@payroll/demo-data/broker-commission`. It only re-exports the data
 * set's own selectors and types (packages/demo-data/src/broker/); it
 * holds no data and no state. A single path segment keeps it inside the
 * web app's workspace-import rule.
 */
export { buildBrokerBook } from "./broker/book";
export { lineOf, splitsFor } from "./broker/commissions";
export { INSURERS } from "./broker/reference";
export { commissionRate } from "./broker/home-online";
export { vatOf } from "./broker/util";
export { SLOT_TARGETS } from "./broker/targets";
export type { SlotTarget } from "./broker/targets";
export {
  BROKER_STATEMENT_MONTH, BROKER_TODAY, BROKER_VAT_BPS,
} from "./broker/types";
export type {
  BrokerBook, CommissionLine, CommissionSplit, ExpectedCommission,
  Insurer, InsurerStatement, Policy, PremiumInvoice, StatementLine,
  StatementLineKind, StaffSlot,
} from "./broker/types";
