import { buildBrokerBook } from "../broker-comms/source";
import type { Customer, DocLine, Invoice, Quote } from "./model";

/**
 * The insurance broker's version of the sales seed (broker edition):
 * the ledger's clients are the first four company clients of the broker
 * book, with their names exactly as Client 360 shows them, and the
 * lines are the broker's own fees. Ids, dates, amounts and states stay
 * as the bank's seed has them (seed.ts), so every figure, count and
 * aged balance behaves the same; only the words change. seed.ts reads
 * this through `byWorkforce`, so the bank's seed is never edited.
 *
 * Every company carries "Demo". No Arabic is written (it stays parked):
 * the Arabic slot repeats the English.
 */

/** The ledger's clients: the book's first four companies, in order. */
export function brokerCustomers(bank: readonly Customer[]):
  readonly Customer[] {
  const companies = buildBrokerBook().clients
    .filter((c) => c.kind === "company");
  return bank.map((c, i): Customer => {
    const b = companies[i]!;
    const who = b.contactPerson;
    return { ...c, name: b.name, nameAr: b.name,
      // The bank's fourth client has no TRN; the broker's keeps that.
      trn: c.trn === "" ? "" : (b.trn ?? ""),
      contact: who === undefined || who.name === "" ? b.email
        : `${who.name}, ${who.role.toLowerCase()}` };
  });
}

/** The broker's words for a line of the bank's seed (amounts stay). */
const FEES: Readonly<Record<string, string>> = {
  "Payroll outsourcing service, August": "Policy servicing fee, August",
  "Payslip printing": "Policy document printing",
  "Shift rota set-up": "Claims support set-up",
  "Training workshop": "Client risk workshop",
  "Software subscription, annual": "Fleet reporting subscription, annual",
  "Advisory work for a client abroad": "Advisory work for a group abroad",
  "Consulting day": "Risk review day",
};

const words = (l: DocLine): DocLine =>
  ({ ...l, description: FEES[l.description] ?? l.description });

export const brokerQuotes = (bank: readonly Quote[]): readonly Quote[] =>
  bank.map((q) => ({ ...q, lines: q.lines.map(words),
    note: q.note.replace("The customer", "The client") }));

export const brokerInvoices = (bank: readonly Invoice[]):
  readonly Invoice[] => bank.map((i) => ({ ...i, lines: i.lines.map(words) }));
