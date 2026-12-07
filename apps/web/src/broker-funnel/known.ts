import { campaignKnown } from "../broker-campaigns/known-people";
import type { CampaignsSlice } from "../broker-campaigns/state";
import { linkOfToken, quoteToken, type QuoteLine, type QuoteLink }
  from "./link";
import type { AboutForm } from "./types";

/**
 * The people a personal link can belong to: the leads and contacts of
 * the sales desk (read through the demo store, structurally, so this
 * file names no CRM type). A token is worked out from the lead, the
 * campaign and the line, so the open list below is all that is needed
 * to check one. The campaign id is null until the campaigns module
 * supplies its own links.
 */
export interface KnownPerson {
  leadId: string;
  name: string;
  phone: string;
  email: string;
  campaignId: string | null;
  /** The line the link is for (a campaign link may be for another). */
  line: QuoteLine;
}

export interface Prefill {
  leadId: string;
  campaignId: string | null;
  line: QuoteLine;
  about: Pick<AboutForm, "name" | "mobile" | "email">;
}

interface Crmish {
  crm?: { leads?: readonly { id: string; name: string; phone: string;
    email: string; state: string }[];
  contacts?: readonly { id: string; name: string; phone: string;
    email: string }[] };
  brokerCampaigns?: CampaignsSlice["brokerCampaigns"];
}

/** Leads still being worked (not converted, not disqualified). */
export function knownPeople(s: Crmish): KnownPerson[] {
  const leads = (s.crm?.leads ?? [])
    .filter((l) => l.state === "new" || l.state === "working" ||
      l.state === "qualified")
    .map((l) => ({ leadId: l.id, name: l.name, phone: l.phone,
      email: l.email, campaignId: null, line: "motor" as const }));
  // The personal links of campaigns, after the desk's own leads.
  const camp = campaignKnown({ brokerCampaigns: s.brokerCampaigns ?? [],
    ...(s.crm === undefined ? {} : { crm: s.crm }) })
    .map((k) => ({ leadId: k.leadId, name: k.name, phone: k.phone,
      email: k.email, campaignId: k.campaignId, line: k.line }));
  return [...leads, ...camp];
}

export const linksOf = (people: readonly KnownPerson[]): QuoteLink[] =>
  people.map((p) => ({ leadId: p.leadId, campaignId: p.campaignId,
    line: p.line }));

/** What a personal token prefills, or null for a token nobody holds. */
export function prefillOf(token: string, people: readonly KnownPerson[]):
  Prefill | null {
  const hit = linkOfToken(token, linksOf(people));
  const who = hit === null ? undefined
    : people.find((p) => p.leadId === hit.leadId);
  return hit === null || who === undefined ? null : { leadId: hit.leadId,
    campaignId: hit.campaignId, line: hit.line, about: { name: who.name,
      mobile: who.phone, email: who.email } };
}

export const personalLink = (p: KnownPerson): string =>
  quoteToken({ leadId: p.leadId, campaignId: p.campaignId,
    line: p.line });
