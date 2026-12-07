import { linkOfToken, quoteToken, type QuoteLink } from "./link";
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
  about: Pick<AboutForm, "name" | "mobile" | "email">;
}

interface Crmish {
  crm?: { leads?: readonly { id: string; name: string; phone: string;
    email: string; state: string }[] };
}

/** Leads still being worked (not converted, not disqualified). */
export function knownPeople(s: Crmish): KnownPerson[] {
  return (s.crm?.leads ?? [])
    .filter((l) => l.state === "new" || l.state === "working" ||
      l.state === "qualified")
    .map((l) => ({ leadId: l.id, name: l.name, phone: l.phone,
      email: l.email, campaignId: null }));
}

export const linksOf = (people: readonly KnownPerson[]): QuoteLink[] =>
  people.map((p) => ({ leadId: p.leadId, campaignId: p.campaignId,
    line: "motor" as const }));

/** What a personal token prefills, or null for a token nobody holds. */
export function prefillOf(token: string, people: readonly KnownPerson[]):
  Prefill | null {
  const hit = linkOfToken(token, linksOf(people));
  const who = hit === null ? undefined
    : people.find((p) => p.leadId === hit.leadId);
  return hit === null || who === undefined ? null : { leadId: hit.leadId,
    campaignId: hit.campaignId, about: { name: who.name,
      mobile: who.phone, email: who.email } };
}

export const personalLink = (p: KnownPerson): string =>
  quoteToken({ leadId: p.leadId, campaignId: p.campaignId,
    line: "motor" });
