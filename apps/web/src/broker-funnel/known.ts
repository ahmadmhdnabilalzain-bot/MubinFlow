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
}

export interface Prefill {
  leadId: string;
  campaignId: string | null;
  /** The line of cover the link was sent for. */
  line: QuoteLine;
  about: Pick<AboutForm, "name" | "mobile" | "email">;
}

interface Crmish {
  crm?: { leads?: readonly { id: string; name: string; phone: string;
    email: string; state: string }[];
  contacts?: readonly { id: string; name: string; phone: string;
    email: string }[] };
}

/** Leads still being worked (not converted, not disqualified). */
export function knownPeople(s: Crmish): KnownPerson[] {
  const leads = (s.crm?.leads ?? [])
    .filter((l) => l.state === "new" || l.state === "working" ||
      l.state === "qualified")
    .map((l) => ({ leadId: l.id, name: l.name, phone: l.phone,
      email: l.email, campaignId: null }));
  // A contact a campaign wrote to opens with their own details too.
  const contacts = (s.crm?.contacts ?? []).map((c) => ({ leadId: c.id,
    name: c.name, phone: c.phone, email: c.email, campaignId: null }));
  return [...leads, ...contacts];
}

export const linksOf = (people: readonly KnownPerson[]): QuoteLink[] =>
  people.map((p) => ({ leadId: p.leadId, campaignId: p.campaignId,
    line: "motor" as const }));

/** A campaign recipient's link with their name (passed in by the page
 * from the campaigns module, so this file names no campaign type). */
export type CampaignLink = QuoteLink & { name: string; email?: string;
  phone?: string };

/** What a personal token prefills, or null for a token nobody holds: a
 * lead's own link, or a link a campaign sent (with that campaign and
 * line; a recipient who is not a lead is greeted by name only). */
export function prefillOf(token: string, people: readonly KnownPerson[],
  campaign: readonly CampaignLink[] = []): Prefill | null {
  const hit = linkOfToken(token, [...linksOf(people), ...campaign]);
  if (hit === null) return null;
  const who = people.find((p) => p.leadId === hit.leadId);
  const sent = campaign.find((c) => c.leadId === hit.leadId &&
    c.campaignId === hit.campaignId && c.line === hit.line);
  const name = who?.name ?? sent?.name;
  return name === undefined ? null : { leadId: hit.leadId,
    campaignId: hit.campaignId, line: hit.line, about: { name,
      mobile: who?.phone ?? sent?.phone ?? "",
      email: who?.email ?? sent?.email ?? "" } };
}

export const personalLink = (p: KnownPerson): string =>
  quoteToken({ leadId: p.leadId, campaignId: p.campaignId,
    line: "motor" });

/** The first word of a person's name, for "Welcome, <first name>". */
export const firstName = (name: string): string =>
  name.trim().split(/\s+/)[0] ?? "";
