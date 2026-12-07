import { world } from "../../crm/world";
import type { DemoState } from "../../demo/state";
import { QUOTE_LINES, type QuoteLink } from "../link";

/**
 * The CRM reads of the public journey, kept in a file named for the
 * CRM so the rest of the funnel never imports it: the lead behind a
 * personal link, and the links known from the leads.
 */
export interface LeadFacts {
  name: string;
  email: string;
  phone: string;
}

export function leadOf(s: Pick<DemoState, "crm">, id: string | undefined)
  : LeadFacts | undefined {
  const l = world(s.crm).leads.find((x) => x.id === id);
  return l === undefined ? undefined : { name: l.contactName === ""
    ? l.name : l.contactName, email: l.email, phone: l.phone };
}

/** Every personal link the leads can have (one per lead and line). */
export const knownLinks = (s: Pick<DemoState, "crm">): QuoteLink[] =>
  world(s.crm).leads.flatMap((l) => QUOTE_LINES.map((line) =>
    ({ leadId: l.id, campaignId: null, line })));
