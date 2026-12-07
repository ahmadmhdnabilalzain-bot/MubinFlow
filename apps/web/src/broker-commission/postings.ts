import { fils } from "@payroll/engine";
import type { OtherPosting } from "../ledger/derive";
import { isBroker } from "../broker-premiums/postings";
import { invoiceLines, receiptLines, sharesLines, type JournalLine }
  from "./chart";
import {
  brokerageInvoices, checkAll, payeeStatements, type StatementCheck,
} from "./model";
import type { Stamp } from "./model";
import { brokerBook, vatOf, type BrokerBook } from "./source";
import { MONTH_TEXT } from "./words";

/**
 * The broker's commission journals, one set per insurer statement,
 * stable ids `broker:com:<step>:<statement>`, balanced, in the ledger's
 * own chart (see chart.ts):
 * - earned (the statement is in): Dr 1310 commission and VAT; Cr 4010
 *   commission net; Cr 2310 VAT on it. The same lines the VAT page shows.
 * - shares: Dr 6420, Cr 2020, the producer and handler shares (the
 *   agency keeps the rest, so it has no line).
 * - received (marked after sign-off): Dr 1010, Cr 1310, what the
 *   statement paid plus the 5% VAT on it. Taking the mark back removes
 *   the journal; a difference not paid stays on the receivable.
 * The hook returns NOTHING unless the tenant is a broker.
 */
const BY = "Broker back office";

const asPosting = (lines: readonly JournalLine[]): OtherPosting["lines"] =>
  lines.filter((l) => l.debit !== 0n || l.credit !== 0n)
    .map((l) => ({ account: l.account, debit: l.debit, credit: l.credit }));

/** What the insurer pays when it settles: the commission and its VAT. */
export const paidWithVat = (c: StatementCheck) =>
  fils(c.received + vatOf(c.received));

export function commissionPostings(book: BrokerBook,
  cs: readonly StatementCheck[], received: Readonly<Record<string, Stamp>>)
  : OtherPosting[] {
  const out: OtherPosting[] = [];
  for (const c of cs) {
    const id = c.statement.id;
    const date = c.statement.receivedOn;
    const [inv] = brokerageInvoices([c]);
    if (inv === undefined) continue;
    out.push({ id: `broker:com:earned:${id}`, date, by: BY,
      source: "broker-commission",
      detail: `Commission invoice ${inv.no} to ${c.insurer.name}, ` +
        `${MONTH_TEXT}`,
      lines: asPosting(invoiceLines(inv.no, inv.net, inv.vat)) });
    const shares = payeeStatements(book, [c])
      .filter((p) => p.payee !== "HOUSE")
      .reduce((n, p) => n + p.total, 0n);
    if (shares > 0n) {
      out.push({ id: `broker:com:shares:${id}`, date, by: BY,
        source: "broker-shares",
        detail: `Producer and handler shares of ${c.insurer.name}'s ` +
          `${MONTH_TEXT} commission`,
        lines: asPosting(sharesLines(inv.no, fils(shares))) });
    }
    const got = received[id];
    if (got !== undefined && c.received > 0n) {
      out.push({ id: `broker:com:received:${id}`, date: got.on, by: BY,
        source: "broker-commission-received",
        detail: `Commission received from ${c.insurer.name}, ` +
          `${MONTH_TEXT}, with VAT`,
        lines: asPosting(receiptLines(inv.no, paidWithVat(c))) });
    }
  }
  return out;
}

/** The ledger's hook: [] unless the tenant is a broker. */
export function brokerCommissionHook(s: {
  brokerComRes: Parameters<typeof checkAll>[1];
  brokerComRecv: Readonly<Record<string, Stamp>>;
}): readonly OtherPosting[] {
  if (!isBroker()) return [];
  const book = brokerBook();
  return commissionPostings(book, checkAll(book, s.brokerComRes),
    s.brokerComRecv);
}
