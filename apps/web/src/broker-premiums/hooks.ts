import { useMemo } from "react";
import { buildBrokerBook } from "./source";
import { useDemo } from "../demo/state";
import { withFunnelBase } from "../broker-funnel/overlay";
import { withOnlineSales } from "../broker-funnel/health/book";
import { booksOfState } from "./issued";
import { premiumStateOf, type Books } from "./world";

/** The premium books for the story as it stands now. */
export function useBooks(): Books {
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
