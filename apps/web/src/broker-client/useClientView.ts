import { useMemo } from "react";
import { invoiceBaseOf } from "../broker-premiums/issued";
import { withReceipts } from "../broker-premiums/overlay";
import { withFunnel } from "../broker-funnel/overlay";
import { invoiceNosOf, policyNosOf, withOnlineSales }
  from "../broker-funnel/health/book";
import { invoiceNosOf as homeInvoiceNos, policyNosOf as homeNos,
  withHomeSales } from "../broker-funnel/home/book";
import { useDemo } from "../demo/state";
import { withLiveClaims } from "./live";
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
  const homes = state.bfHome.sales;
  const placements = state.crm?.placements;
  return useMemo(() => withHomeSales(withOnlineSales(withFunnel(
    withReceipts(brokerBook(), state.bkPrem), state.brokerFunnel), sales,
  policyNosOf(sales, placements), { money: true,
    invoiceNos: invoiceNosOf(sales, placements, invoiceBaseOf(
      brokerBook())) }), homes, homeNos(homes, placements),
  { money: true, invoiceNos: homeInvoiceNos(homes, placements,
    invoiceBaseOf(brokerBook())) }),
  [state.bkPrem, state.brokerFunnel, sales, homes, placements]);
}

/** The signed-in client's own records, or null for anyone else. The
 * only way a client page reads the broker's book (scope.ts). */
export function useClientView(): ClientView | null {
  const { state } = useDemo();
  const id = state.clientId;
  const contact = state.contactId;
  const book = useLiveBook();
  const { brokerMedical, brokerMc, brokerReimb, brokerTotalLoss } = state;
  /* Claims are read through the store that owns each state (medical
   * steps, the motor claims store), so the client sees the same state
   * as the staff. */
  return useMemo(() => {
    if (id === null) return null;
    return clientView(withLiveClaims(book, { brokerMedical, brokerMc,
      brokerReimb, brokerTotalLoss }), id, contact);
  }, [id, contact, book, brokerMedical, brokerMc, brokerReimb,
    brokerTotalLoss]);
}
