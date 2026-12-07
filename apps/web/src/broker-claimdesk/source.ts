/* The claims desk's ONE file that reads the demo data package (the
   boundary test lists it by name). Everything else in this folder
   imports the data, its types and the day arithmetic from here. */
import { buildBrokerBook, type BrokerBook }
  from "@payroll/demo-data/broker-claimdesk";

export {
  BROKER_NOW, motorClaimsPastTarget, toDays, fromDays,
} from "@payroll/demo-data/broker-claimdesk";
export type {
  BrokerBook, BrokerClient, Claim, ClaimKind, ClaimState, ClientDocument,
  ContactPoint, Insurer, InsurerClaimSettings, InsurerMessage, Policy,
} from "@payroll/demo-data/broker-claimdesk";

/**
 * The broker data set, built once per page load (it is pure and
 * deterministic, so the cache holds nothing of the story).
 */
let cached: BrokerBook | null = null;

export function deskBook(): BrokerBook {
  cached ??= buildBrokerBook();
  return cached;
}
