import type { QuoteLine } from "../broker-funnel/link";
import { buildBrokerBook } from "./source";
import { allCampaigns } from "./links";
import type { CampaignsSlice } from "./state";

/**
 * The people a campaign's personal links belong to, with what the quote
 * journey prefills (name, mobile, email) and the campaign and line of
 * the link. A client's details come from the book; a lead's or
 * contact's from the sales rows (read structurally, so this file names
 * no sales type). Pure.
 */
export interface CampaignKnown {
  leadId: string;
  name: string;
  phone: string;
  email: string;
  campaignId: string;
  line: QuoteLine;
}

interface Row { id: string; name: string; phone: string; email: string }
interface Host extends Pick<CampaignsSlice, "brokerCampaigns"> {
  crm?: { leads?: readonly Row[]; contacts?: readonly Row[] };
}

export function campaignKnown(s: Host): CampaignKnown[] {
  const book = buildBrokerBook();
  const clients = new Map(book.clients.map((c) => [c.id, c]));
  const rows = new Map<string, Row>();
  for (const r of [...(s.crm?.leads ?? []), ...(s.crm?.contacts ?? [])]) {
    rows.set(r.id, r);
  }
  return allCampaigns(s).flatMap((c) => c.recipients.flatMap((r) => {
    const cl = clients.get(r.id);
    const row = rows.get(r.id);
    const who = cl !== undefined
      ? { phone: cl.phone, email: cl.email }
      : row === undefined ? null : row;
    return who === null ? [] : [{ leadId: r.id, name: r.name,
      phone: who.phone, email: who.email, campaignId: c.id,
      line: c.line }];
  }));
}
