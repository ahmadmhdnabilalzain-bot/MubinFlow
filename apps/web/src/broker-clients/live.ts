import { useMemo } from "react";
import { withFunnel } from "../broker-funnel/overlay";
import { policyNosOf, withOnlineSales }
  from "../broker-funnel/health/book";
import { useDemo } from "../demo/state";
import { brokerBook, type BrokerBook } from "./source";

/** The book Client 360 reads: the data set plus the clients who bought
 * from the public quote journey (their policy, vehicle and invoice). */
export function useClientsBook(): BrokerBook {
  const { state } = useDemo();
  const sales = state.bfHealth.sales;
  const placements = state.crm?.placements;
  return useMemo(() => withOnlineSales(withFunnel(brokerBook(),
    state.brokerFunnel), sales, policyNosOf(sales, placements),
  { money: false }), [state.brokerFunnel, sales, placements]);
}
