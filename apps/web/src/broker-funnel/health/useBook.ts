import { useMemo } from "react";
import { useDemo } from "../../demo/state";
import { policyNosOf, withOnlineSales } from "./book";
import type { BrokerBook } from "./source";

/**
 * The staff side's book with the online purchases added (clients,
 * households and policies; the money is the premium book's, which
 * reads the issued placements). The client app reads the whole story
 * through `useLiveBook` instead.
 */
export function useOnlineBook(base: BrokerBook): BrokerBook {
  const { state } = useDemo();
  const sales = state.bfHealth.sales;
  const placements = state.crm?.placements;
  return useMemo(() => withOnlineSales(base, sales,
    policyNosOf(sales, placements), { money: false }),
  [base, sales, placements]);
}
