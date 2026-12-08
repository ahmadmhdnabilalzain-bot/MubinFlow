import { withFunnel } from "../broker-funnel/overlay";
import { policyNosOf, withHomeSales } from "../broker-funnel/home/book";
import { withHealthSales } from "../broker-client/useClientView";
import type { DemoState, Role } from "../demo/state";
import type { BrokerBook } from "./source";

/**
 * THE ONE SCOPE for every broker-side answer: the book a seat may see,
 * with the clients who bought online added: motor buyers ("fnc-" ids,
 * the quote journey), health buyers (the plan journey) and home buyers
 * ("cli-hm-" ids), so every online buyer gets the same assistant as
 * any client. Today a seat sees the whole book. When the rule "a sales
 * manager sees everything, a salesperson only their own leads and
 * clients" lands (OB1), change this function only: the assistant reads
 * nothing else.
 */
export function visibleBook(state: Pick<DemoState, "brokerFunnel"> &
  Parameters<typeof withHealthSales>[1] &
  Partial<Pick<DemoState, "bfHome">>, _role: Role, book: BrokerBook):
  BrokerBook {
  const homes = state.bfHome?.sales ?? [];
  return withHomeSales(withHealthSales(withFunnel(book,
    state.brokerFunnel), state), homes,
  policyNosOf(homes, state.crm?.placements), { money: true });
}
