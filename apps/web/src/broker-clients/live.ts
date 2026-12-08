import { useMemo } from "react";
import { useBook } from "../broker-book/hook";
import { withCancelled } from "../broker-premiums/cancel";
import { withFunnel } from "../broker-funnel/overlay";
import { policyNosOf, withOnlineSales }
  from "../broker-funnel/health/book";
import { policyNosOf as homeNos, withHomeSales }
  from "../broker-funnel/home/book";
import { useDemo } from "../demo/state";
import { brokerBook, type BrokerBook } from "./source";

/** The whole book: the data set (with the policies cancelled in the
 * story) plus the clients who bought from the public quote journey
 * (their policy, vehicle and invoice). Nobody holds a journey's buyer
 * until the manager gives it out. */
function useWholeBook(): BrokerBook {
  const { state } = useDemo();
  const sales = state.bfHealth.sales;
  const homes = state.bfHome.sales;
  const placements = state.crm?.placements;
  return useMemo(() => withHomeSales(withOnlineSales(withCancelled(
    withFunnel(brokerBook(), state.brokerFunnel), state.bkPrem), sales,
  policyNosOf(sales, placements), { money: false }), homes,
  homeNos(homes, placements), { money: false }),
  [state.brokerFunnel, state.bkPrem, sales, homes, placements]);
}
/** The book Client 360 reads: the data set plus the clients who bought
 * from the public quote journey (their policy, vehicle and invoice),
 * with the assignments applied and, for a salesperson, only their own
 * clients and what hangs off them (broker-book). */
export function useClientsBook(): BrokerBook {
  const whole = useWholeBook();
  const { scoped } = useBook();
  return useMemo(() => scoped(whole), [whole, scoped]);
}

/** The plain refusal for a client who exists but is in another
 * person's book, or null when the seat may open it (or it is unknown). */
export function useClientRefusal(clientId: string): string | null {
  const whole = useWholeBook();
  const { book, refusal } = useBook();
  if (book.all || book.client(clientId)) return null;
  const exists = whole.clients.some((c) => c.id === clientId);
  return exists ? refusal(clientId) : null;
}
