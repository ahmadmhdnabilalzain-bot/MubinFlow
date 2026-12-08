import type { BrokerBook } from "./source";
import type { Books } from "./world";

/**
 * The premium books of one salesperson (broker-book, OB2): only the
 * invoices, receipts, credit notes and past-due rows of the clients in
 * their book, so every count and total on the premium pages is worked
 * out from the rows the seat can read. Pure.
 */
export function booksIn(b: Books, book: BrokerBook,
  has: (clientId: string) => boolean): Books {
  const invoices = b.invoices.filter((v) => has(v.inv.clientId));
  const ids = new Set(invoices.map((v) => v.inv.id));
  return { book,
    invoices,
    receipts: b.receipts.filter((r) => ids.has(r.invoiceId)),
    credits: b.credits.filter((c) => has(c.clientId)),
    pastDue: b.pastDue.filter((x) => has(x.clientId)) };
}
