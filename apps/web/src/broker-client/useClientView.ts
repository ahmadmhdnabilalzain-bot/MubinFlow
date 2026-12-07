import { useMemo } from "react";
import { withReceipts } from "../broker-premiums/overlay";
import { policyNosOf, withOnlineSales }
  from "../broker-funnel/health/book";
import { useDemo } from "../demo/state";
import { claimsWithSteps } from "../broker-medical-claims/state";
import { clientView, type ClientView } from "./scope";
import type { BrokerBook } from "./source";
import { brokerBook } from "./viewer";

/**
 * The broker's book as the story leaves it: the data set plus the
 * payments made in the demo (a client paying in the app, a back-office
 * receipt). Everything that shows paid or due reads this book, so a
 * payment shows on every screen and survives a reload with the story.
 */
export function useLiveBook(): BrokerBook {
  const { state } = useDemo();
  const sales = state.bfHealth.sales;
  const placements = state.crm?.placements;
  return useMemo(() => withOnlineSales(withReceipts(brokerBook(),
    state.bkPrem), sales, policyNosOf(sales, placements)),
  [state.bkPrem, sales, placements]);
}

/** The signed-in client's own records, or null for anyone else. The
 * only way a client page reads the broker's book (scope.ts). */
export function useClientView(): ClientView | null {
  const { state } = useDemo();
  const id = state.clientId;
  const book = useLiveBook();
  const steps = state.brokerMedical;
  /* Medical claims are read through the steps staff recorded, so the
   * client sees the same state as the staff (one source). */
  return useMemo(() => id === null ? null : clientView({ ...book,
    claims: claimsWithSteps(book.claims, { brokerMedical: steps }) }, id),
  [id, book, steps]);
}
