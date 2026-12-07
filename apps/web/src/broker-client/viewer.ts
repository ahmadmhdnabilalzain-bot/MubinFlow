import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import type { BrokerBook } from "@payroll/demo-data/broker/types";
import { tenantConfig } from "../tenant/tenant";
import type { ClientViewer } from "./access";
import { clientScope, type ClientScope } from "./scope";

/**
 * The broker's book as the client seat reads it, and the viewer a
 * client signs in as (W15a). The book is built once per page load from
 * fixed seeds (pure, no clock), so a cached copy is the same data every
 * time; it is never changed.
 */
let cached: BrokerBook | null = null;
const scopes = new Map<string, ClientScope>();

/** The broker data set, built on first use. */
export function brokerBook(): BrokerBook {
  cached ??= buildBrokerBook();
  return cached;
}

/** True for the broker company only: no other sector has clients. */
export const isBrokerCompany = (): boolean =>
  tenantConfig().sector.profile === "broker";

/** May this client id sign in: a broker company and a known head. */
export function clientSeatOffered(clientId: string): boolean {
  if (!isBrokerCompany()) return false;
  return brokerBook().clients.some((c) => c.id === clientId &&
    c.kind === "individual");
}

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
}

/** The viewer of a state, or undefined for anyone else. */
export function clientViewerOf(s: ClientState): ClientViewer | undefined {
  if (typeof s.clientId !== "string" || s.clientId === "") return undefined;
  let scope = scopes.get(s.clientId);
  if (scope === undefined) {
    scope = clientScope(brokerBook(), s.clientId);
    scopes.set(s.clientId, scope);
  }
  return { scope, broker: isBrokerCompany() };
}
