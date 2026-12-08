import {
  BROKER_STATEMENT_MONTH,
  BROKER_TODAY,
  BROKER_VAT_BPS,
  buildBrokerBook,
  commissionRate,
  INSURERS,
  lineOf,
  SLOT_TARGETS,
  splitsFor,
  vatOf,
  type BrokerBook,
} from "@payroll/demo-data/broker-commission";
import {
  canSignOff,
  reconcile,
  type ReconInput,
  type ReconResult,
} from "@payroll/demo-data/recon-match";
import type {
  BankStatement,
  ExpectedItem,
  ReconPeriod,
  StatementLine as BankLine,
} from "@payroll/demo-data/recon";

/**
 * The module's only door to the data. Everything else in this folder
 * gets the broker data set and the shared matching engine from here,
 * so the import boundary (tests/unit/boundaries.test.ts) lists one
 * file. The matching engine is imported and never edited; the broker
 * data set is read through its own types and selectors.
 */
export type {
  BankStatement,
  BankLine,
  BrokerBook,
  ExpectedItem,
  ReconInput,
  ReconPeriod,
  ReconResult,
};
export type {
  SlotTarget,
  CommissionSplit,
  ExpectedCommission,
  Insurer,
  InsurerStatement,
  Policy,
  PremiumInvoice,
  StaffSlot,
  StatementLine,
  StatementLineKind,
} from "@payroll/demo-data/broker-commission";
export {
  BROKER_STATEMENT_MONTH,
  BROKER_TODAY,
  BROKER_VAT_BPS,
  canSignOff,
  commissionRate,
  INSURERS,
  lineOf,
  reconcile,
  SLOT_TARGETS,
  splitsFor,
  vatOf,
};

/** The data set, built once (it is pure and fixed). */
let built: BrokerBook | null = null;
export function brokerBook(): BrokerBook {
  built ??= buildBrokerBook();
  return built;
}
