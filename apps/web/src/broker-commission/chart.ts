import { fils, type Fils } from "@payroll/engine";
import { accountOf } from "../ledger/accounts";

/**
 * The accounts of the broker's commission journals. There is ONE chart:
 * the ledger's own (ledger/accounts.ts). The brokerage VAT page and the
 * ledger journals use the same codes, so a figure on one page is the
 * figure on the other. Nothing is added to the shared chart.
 *
 *   1310 trade receivables   commission and VAT an insurer owes us
 *   4010 income              commission earned, net of VAT
 *   2310 output VAT          5% on the brokerage invoices
 *   6420 agent fees          the producer and handler shares of it
 *   2020 accrued expenses    those shares, owed to the staff
 *   1010 cash                commission received
 */
export type AccountKind = "asset" | "liability" | "income" | "expense";

export const RECEIVABLE = "1310";
export const INCOME = "4010";
export const OUTPUT_VAT = "2310";
export const SHARE_COST = "6420";
export const SHARE_OWED = "2020";
export const CASH = "1010";

export interface BrokerAccount {
  code: string;
  name: string;
  kind: AccountKind;
  note: string;
}

const own = (code: string, kind: AccountKind, note: string)
  : BrokerAccount => ({ code, name: accountOf(code)?.name ?? code, kind,
  note });

/** Read when drawn, so the ledger's name follows the company. */
export const brokerAccounts = (): readonly BrokerAccount[] => [
  own(RECEIVABLE, "asset", "Commission and VAT invoiced to an insurer " +
    "and not yet paid (premium owed by clients sits here too)."),
  own(CASH, "asset", "Commission received from an insurer."),
  own(OUTPUT_VAT, "liability", "5% on commission and fees, owed on the " +
    "broker's invoices."),
  own(SHARE_OWED, "liability", "Producer and handler shares not yet " +
    "paid out."),
  own(INCOME, "income", "Commission and fees earned, net of VAT."),
  own(SHARE_COST, "expense", "The producer and handler shares of " +
    "commission."),
];

/** The same list once, for readers that need only the codes. */
export const BROKER_ACCOUNTS: readonly BrokerAccount[] = brokerAccounts();

/** What each code means for a broker, said beside the ledger's name. */
const ROLE: Readonly<Record<string, string>> = {
  [RECEIVABLE]: "commission and premium owed",
  [OUTPUT_VAT]: "VAT on brokerage income",
  [SHARE_COST]: "producer shares", [SHARE_OWED]: "producer shares owed",
  [CASH]: "commission received" };

/** The ledger's name for the code, with the broker's meaning of it. */
export const accountName = (code: string): string => {
  const name = accountOf(code)?.name ?? code;
  return ROLE[code] === undefined ? name : `${name} (${ROLE[code]})`;
};

export interface JournalLine {
  entry: string;
  account: string;
  debit: Fils;
  credit: Fils;
}

/** True when a set of lines balances to the fils. */
export const balanced = (lines: readonly JournalLine[]): boolean =>
  lines.reduce((n, l) => n + l.debit - l.credit, 0n) === 0n;

const none = fils(0n);

/** An invoice to an insurer: receivable against income and VAT. */
export function invoiceLines(entry: string, net: Fils, vat: Fils)
  : JournalLine[] {
  return [
    { entry, account: RECEIVABLE, debit: fils(net + vat), credit: none },
    { entry, account: INCOME, debit: none, credit: net },
    { entry, account: OUTPUT_VAT, debit: none, credit: vat },
  ];
}

/** Producer and handler shares: cost against what is owed to them. */
export function sharesLines(entry: string, shares: Fils): JournalLine[] {
  return [
    { entry, account: SHARE_COST, debit: shares, credit: none },
    { entry, account: SHARE_OWED, debit: none, credit: shares },
  ];
}

/** Commission received: cash in, the receivable down. */
export function receiptLines(entry: string, paid: Fils): JournalLine[] {
  return [
    { entry, account: CASH, debit: paid, credit: none },
    { entry, account: RECEIVABLE, debit: none, credit: paid },
  ];
}
