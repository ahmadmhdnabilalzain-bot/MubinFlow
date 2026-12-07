import { DEFAULT_TENANT } from "@payroll/tenant";
import { ledgerFils, type RecurTemplate } from "@payroll/engine";
import { isBrokerNow } from "../../demo/data/by-workforce";
import { tenantIdOf } from "../../tenant/tenant";
import type { BooksEvent } from "../types";

/**
 * The recurring journals the demonstration opens with (LEDGER 24dm, the
 * build-list row "Recurring journals"): two templates saved by HR, both
 * starting in January 2027, so none is due on the demo's clock, none has
 * run and no journal waits for sign-off. The page therefore opens filled
 * while the default story's figures, tasks and decisions stay as they
 * were. Every amount is fictional and in dirhams (integer fils).
 */
const f = ledgerFils;
const SEED_BY = "emp-028";
const SEED_ON = "2026-10-24";

const BANK_TEMPLATES: readonly RecurTemplate[] = [
  { id: "rt-seed-dep", name: "Depreciation on computer equipment",
    memo: "Depreciation, computer equipment",
    reason: "Straight-line depreciation booked by hand each month.",
    frequency: "monthly", start: "2027-01", end: null, dayRule: "last",
    lines: [
      { account: "6130", debit: f(125_000n), credit: f(0n),
        note: "Fixed asset register, computer equipment" },
      { account: "1215", debit: f(0n), credit: f(125_000n),
        note: "Accumulated depreciation, computer equipment" },
    ] },
  { id: "rt-seed-chg", name: "Bank account charges accrual",
    memo: "Account charges accrued for the quarter",
    reason: "Account charges billed quarterly in arrears are accrued " +
      "at each quarter end.",
    frequency: "quarterly", start: "2027-01", end: "2027-12",
    dayRule: "last",
    lines: [
      { account: "6310", debit: f(30_000n), credit: f(0n),
        note: "Account charges for the quarter" },
      { account: "2020", debit: f(0n), credit: f(30_000n),
        note: "Accrued expenses, bank" },
    ] },
];

/**
 * The insurance broker's templates (broker edition, DB8): the two
 * above read the same for a broker, and a third releases the prepaid
 * licence and professional indemnity cover month by month (the
 * broker's own renewal, kept in the expiry list). Fictional amounts.
 */
const BROKER_TEMPLATES: readonly RecurTemplate[] = [
  ...BANK_TEMPLATES,
  { id: "rt-seed-pi", name: "Licence and indemnity cover release",
    memo: "Prepaid licence and professional indemnity cover released",
    reason: "The yearly licence and indemnity cover are paid in " +
      "advance and released to cost each month.",
    frequency: "monthly", start: "2027-01", end: "2027-12",
    dayRule: "last",
    lines: [
      { account: "6540", debit: f(18_000n), credit: f(0n),
        note: "Licence and indemnity cover for the month" },
      { account: "1120", debit: f(0n), credit: f(18_000n),
        note: "Prepayments, licence and indemnity cover" },
    ] },
];

const asSaves = (list: readonly RecurTemplate[]): readonly BooksEvent[] =>
  list.map((template) => ({ kind: "recurring-save", template, seq: 0,
    by: SEED_BY, on: SEED_ON }) as BooksEvent);

/**
 * The seeded saves, read beside the books log and never written into it.
 * Their seq is 0: the log numbers its own entries from 1 (BOOKS_INITIAL),
 * so a seeded entry can never share a number with a real one.
 */
export const RECURRING_SEED: readonly BooksEvent[] =
  asSaves(BANK_TEMPLATES);

/** The broker's seeded saves (same rules as above). */
export const BROKER_RECURRING_SEED: readonly BooksEvent[] =
  asSaves(BROKER_TEMPLATES);

/**
 * The seed for the company on screen: Zarqan Demo Bank's default story
 * for the default tenant, the broker's own for the broker, and none for
 * any other company (another tenant id).
 */
export function recurringSeed(): readonly BooksEvent[] {
  if (isBrokerNow()) return BROKER_RECURRING_SEED;
  const search = typeof location === "undefined" ? "" : location.search;
  return tenantIdOf(search) === DEFAULT_TENANT ? RECURRING_SEED : [];
}
