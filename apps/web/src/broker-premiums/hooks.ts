import { useMemo } from "react";
import { buildBrokerBook } from "./source";
import { useDemo } from "../demo/state";
import { booksOfState } from "./issued";
import { useOnlineBook } from "../broker-funnel/health/useBook";
import { premiumStateOf, type Books } from "./world";

/** The premium books for the story as it stands now. */
export function useBooks(): Books {
  const { state } = useDemo();
  const own = useMemo(() => buildBrokerBook(), []);
  const placements = state.crm?.placements;
  // Online buyers are clients here too (the money is the placement's).
  const base = useOnlineBook(own);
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
