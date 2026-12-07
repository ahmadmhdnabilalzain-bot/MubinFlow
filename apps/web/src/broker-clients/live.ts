import { useMemo } from "react";
import { withCancelled } from "../broker-premiums/cancel";
import { withFunnel } from "../broker-funnel/overlay";
import { policyNosOf, withOnlineSales }
  from "../broker-funnel/health/book";
import { useDemo } from "../demo/state";
import { brokerBook, type BrokerBook } from "./source";

/** The book Client 360 reads: the data set (with the policies cancelled
 * in the story) plus the clients who bought
 * from the public quote journey (their policy, vehicle and invoice). */
export function useClientsBook(): BrokerBook {
  const { state } = useDemo();
  const sales = state.bfHealth.sales;
  const placements = state.crm?.placements;
  return useMemo(() => withOnlineSales(withCancelled(withFunnel(
    brokerBook(), state.brokerFunnel), state.bkPrem), sales,
  policyNosOf(sales, placements), { money: false }),
  [state.brokerFunnel, state.bkPrem, sales, placements]);
}
