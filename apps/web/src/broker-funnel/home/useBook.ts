import { useMemo } from "react";
import { useDemo } from "../../demo/state";
import { policyNosOf, withHomeSales } from "./book";
import type { BrokerBook } from "./source";

/**
 * The staff side's book with the online home purchases added (clients
 * and policies; the money is the premium book's, which reads the issued
 * placements). The client app reads the whole story through
 * `useLiveBook` instead.
 */
export function useHomeBook(base: BrokerBook): BrokerBook {
  const { state } = useDemo();
  const sales = state.bfHome.sales;
  const placements = state.crm?.placements;
  return useMemo(() => withHomeSales(base, sales,
    policyNosOf(sales, placements), { money: false }),
  [base, sales, placements]);
}
