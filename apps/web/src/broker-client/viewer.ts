import { buildBrokerBook, type BrokerBook } from "./source";
import { tenantConfig } from "../tenant/tenant";
import type { ClientViewer } from "./access";
import { clientScope, type ClientScope } from "./scope";
import { COMPANY_CONTACTS, contactById } from "./contacts";
import { withFunnel } from "../broker-funnel/overlay";
import type { FunnelState } from "../broker-funnel/state";
import { isOnlineClientId, withOnlineSales }
  from "../broker-funnel/health/book";
import type { OnlineSale } from "../broker-funnel/health/model";
import { withHomeSales } from "../broker-funnel/home/book";
import type { HomeSale } from "../broker-funnel/home/model";
import { isHomeClientId } from "../broker-funnel/home/sale";

/**
 * The broker's book as the client seat reads it, and the viewer a
 * client signs in as (W15a). The book is built once per page load from
 * fixed seeds (pure, no clock), so a cached copy is the same data every
 * time; it is never changed.
 */
let cached: BrokerBook | null = null;
const scopes = new Map<string, ClientScope>();
/** Online buyers' scopes, per version of the sales list. */
const onlineScopes = new WeakMap<object, Map<string, ClientScope>>();
const homeScopes = new WeakMap<object, Map<string, ClientScope>>();

/** The broker data set, built on first use. */
export function brokerBook(): BrokerBook {
  cached ??= buildBrokerBook();
  return cached;
}

/** True for the broker company only: no other sector has clients. */
export const isBrokerCompany = (): boolean =>
  tenantConfig().sector.profile === "broker";

/** May this client id sign in: a broker company and a known head, a
 * company client that has a contact (corporate side), or a client made
 * by the public quote journey (ids "fnc-<n>"). */
export function clientSeatOffered(clientId: string,
  contactId: string | null = null): boolean {
  if (!isBrokerCompany()) return false;
  if (/^fnc-\d+$/.test(clientId)) return contactId === null;
  if (isOnlineClientId(clientId)) return contactId === null;
  const known = brokerBook().clients.find((c) => c.id === clientId);
  if (known === undefined) return false;
  if (known.kind === "individual") return contactId === null;
  const who = contactById(contactId);
  return who !== null && who.companyId === clientId;
}

/** The company contacts who may sign in (the sign-in screen lists
 * them in their own group, apart from the individual clients). */
export const companyContactsOffered = (): typeof COMPANY_CONTACTS =>
  isBrokerCompany() ? COMPANY_CONTACTS : [];

/** The one fictional household head the demo signs in as: motor and
 * family medical cover, one premium paid, one open (broker-client
 * tests check it still holds after a data change). */
export const DEMO_CLIENT_ID = "cli-053";

/** The household heads who may sign in (those with a household). */
export function clientSignInHeads(): readonly string[] {
  const b = brokerBook();
  return b.households.map((h) => h.headId);
}

/** The state fields a client sign-in reads. */
export interface ClientState {
  /** The client id of a client sign-in ("client:<id>"), else null. */
  clientId?: string | null;
  /** The company contact of a company seat, else null. */
  contactId?: string | null;
  /** The public journeys: a client made there has no row in the data
   * set, so the scope reads the book with theirs added. */
  brokerFunnel?: FunnelState | undefined;
  /** Online health purchases: their buyers are clients too. */
  bfHealth?: { sales: readonly OnlineSale[] } | undefined;
  /** Online home purchases: their buyers are clients too. */
  bfHome?: { sales: readonly HomeSale[] } | undefined;
}

/** The viewer of a state, or undefined for anyone else. */
export function clientViewerOf(s: ClientState): ClientViewer | undefined {
  if (typeof s.clientId !== "string" || s.clientId === "") return undefined;
  if (isHomeClientId(s.clientId)) {
    const homes = s.bfHome?.sales ?? [];
    let by = homeScopes.get(homes);
    if (by === undefined) {
      by = new Map();
      homeScopes.set(homes, by);
    }
    let own = by.get(s.clientId);
    if (own === undefined) {
      own = clientScope(withHomeSales(brokerBook(), homes), s.clientId,
        null);
      by.set(s.clientId, own);
    }
    return { scope: own, broker: isBrokerCompany() };
  }
  if (isOnlineClientId(s.clientId)) {
    const sales = s.bfHealth?.sales ?? [];
    let by = onlineScopes.get(sales);
    if (by === undefined) {
      by = new Map();
      onlineScopes.set(sales, by);
    }
    let own = by.get(s.clientId);
    if (own === undefined) {
      own = clientScope(withOnlineSales(brokerBook(), sales), s.clientId,
        null);
      by.set(s.clientId, own);
    }
    return { scope: own, broker: isBrokerCompany() };
  }
  const f = s.brokerFunnel;
  // A journey's number is in the key: a policy bought after the first
  // look is in the scope of the next one.
  const key = `${s.clientId}~${s.contactId ?? ""}|${
    f === undefined ? 0 : f.order.length}|${f === undefined ? 0
    : Object.values(f.journeys).filter((j) => j.status === "paid")
      .length}`;
  let scope = scopes.get(key);
  if (scope === undefined) {
    scope = clientScope(f === undefined ? brokerBook()
      : withFunnel(brokerBook(), f), s.clientId, s.contactId ?? null);
    scopes.set(key, scope);
  }
  return { scope, broker: isBrokerCompany() };
}
