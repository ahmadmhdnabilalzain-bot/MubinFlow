import { withFunnel } from "../broker-funnel/overlay";
import { policyNosOf, withHomeSales } from "../broker-funnel/home/book";
import type { DemoState, Role } from "../demo/state";
import type { BrokerBook } from "./source";

/**
 * THE ONE SCOPE for every broker-side answer: the book a seat may see,
 * with the clients who bought online added (their ids start "fnc-" for
 * motor, "cli-hm-" for home). Today a seat sees the whole book. When the
 * rule "a sales manager sees everything, a salesperson only their own
 * leads and clients" lands (OB1), change this function only: the
 * assistant reads nothing else.
 */
export function visibleBook(state: Pick<DemoState, "brokerFunnel"> &
  Partial<Pick<DemoState, "bfHome" | "crm">>,
_role: Role, book: BrokerBook): BrokerBook {
  const homes = state.bfHome?.sales ?? [];
  return withHomeSales(withFunnel(book, state.brokerFunnel), homes,
    policyNosOf(homes, state.crm?.placements), { money: true });
}
