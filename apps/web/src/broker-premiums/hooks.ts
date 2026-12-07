import { useMemo } from "react";
import { buildBrokerBook, type BrokerBook } from "./source";
import { withCancelled } from "./cancel";
import { useDemo } from "../demo/state";
import { withFunnelBase } from "../broker-funnel/overlay";
import { withOnlineSales } from "../broker-funnel/health/book";
import { booksOfState } from "./issued";
import { useBook } from "../broker-book/hook";
import { booksIn } from "./scope";
import { premiumStateOf, type Books } from "./world";

/** The premium books for the story as it stands now, cut to the seat's
 * book (broker-book, OB2): a salesperson reads their own clients'
 * invoices only; finance seats, the manager and the principal broker
 * read the whole book. */
export function useBooks(): Books {
  const all = useAllBooks();
  const { book, scoped } = useBook();
  return useMemo(() => book.all ? all
    : booksIn(all, scoped(all.book), (id) => book.client(id)),
  [all, book, scoped]);
}

/** The whole premium books, whoever is signed in. Only for a page that
 * must tell "not found" from "in another book" (an invoice by address). */
export function useAllBooks(): Books {
  const { state } = useDemo();
  const raw = useMemo(() => buildBrokerBook(), []);
  // A client who bought online has no row in the data set: the book
  // gets theirs (no invoice: that comes from the issued placement).
  const sales = state.bfHealth.sales;
  const base = useMemo(() => withOnlineSales(withFunnelBase(raw,
    state.brokerFunnel), sales, {}, { money: false }),
  [raw, state.brokerFunnel, sales]);
  const placements = state.crm?.placements;
  return useMemo(() => booksOfState(base, { bkPrem: state.bkPrem,
    crm: { placements } }), [base, state.bkPrem, placements]);
}

/** The live premium state of every invoice (invoice id to state),
 * for pages that show an invoice beside another record. */
export function usePremiumStates(): ReadonlyMap<string, string> {
  const { state } = useDemo();
  const b = useBooks();
  return useMemo(() => new Map(b.invoices.map((v) =>
    [v.inv.id, premiumStateOf(b, v, state.bkPrem)])),
  [b, state.bkPrem]);
}

/** The broker data set with the story's policy cancellations, for the
 * pages that show a policy's status (Client 360, Home). */
export function useLiveBook(): BrokerBook {
  const { state } = useDemo();
  const base = useMemo(() => buildBrokerBook(), []);
  return useMemo(() => withCancelled(base, state.bkPrem),
    [base, state.bkPrem]);
}
