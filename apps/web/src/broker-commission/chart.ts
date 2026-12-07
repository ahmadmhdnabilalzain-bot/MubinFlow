import { fils, type Fils } from "@payroll/engine";

/**
 * The broker's own chart of accounts, for the money a broker earns and
 * owes (commission, fees, VAT on brokerage, producer shares). It lives
 * here and in no shared file: the shared chart (ledger/accounts.ts) is
 * not edited. The codes carry a BK prefix so they cannot be mistaken
 * for the shared ones. A posting hook (W9b) may map them later.
 */
export type AccountKind = "asset" | "liability" | "income" | "expense";

export interface BrokerAccount {
  code: string;
  name: string;
  kind: AccountKind;
  note: string;
}

export const BROKER_ACCOUNTS: readonly BrokerAccount[] = [
  { code: "BK-1210", name: "Commission receivable from insurers",
    kind: "asset", note: "Brokerage invoiced to an insurer, not yet paid." },
  { code: "BK-2150", name: "VAT on brokerage income", kind: "liability",
    note: "5% on commission and fees, owed on the broker's invoices." },
  { code: "BK-2310", name: "Producer commission payable",
    kind: "liability", note: "Producer and handler shares not yet paid." },
  { code: "BK-4100", name: "Commission income", kind: "income",
    note: "Commission earned from insurers, net of VAT." },
  { code: "BK-4200", name: "Broker fee income", kind: "income",
    note: "Fees the broker charges its clients, net of VAT." },
  { code: "BK-5100", name: "Producer commission cost", kind: "expense",
    note: "The producer and handler shares of commission." },
];

const NAME = new Map(BROKER_ACCOUNTS.map((a) => [a.code, a.name]));
export const accountName = (code: string): string => NAME.get(code) ?? code;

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
    { entry, account: "BK-1210", debit: fils(net + vat), credit: none },
    { entry, account: "BK-4100", debit: none, credit: net },
    { entry, account: "BK-2150", debit: none, credit: vat },
  ];
}

/** Producer and handler shares: cost against what is owed to them. */
export function sharesLines(entry: string, shares: Fils): JournalLine[] {
  return [
    { entry, account: "BK-5100", debit: shares, credit: none },
    { entry, account: "BK-2310", debit: none, credit: shares },
  ];
}
