import type { QuoteLink } from "../broker-funnel/link";
import { buildBrokerBook } from "./source";
import type { CampaignRecord } from "./model";
import { seededCampaigns } from "./seeded";
import type { CampaignsSlice } from "./state";

/** Every campaign: the past ones from the book, then this session's. */
export function allCampaigns(s: Pick<CampaignsSlice, "brokerCampaigns">)
  : CampaignRecord[] {
  return [...seededCampaigns(buildBrokerBook()).map((x) => x.record),
    ...s.brokerCampaigns];
}

/**
 * Every recipient of every campaign, with its campaign and line: the
 * list the quote journey checks a personal link against (linkOfToken).
 */
export function campaignLinks(s: Pick<CampaignsSlice, "brokerCampaigns">)
  : QuoteLink[] {
  return allCampaigns(s).flatMap((c) => c.recipients.map((r) =>
    ({ leadId: r.id, campaignId: c.id, line: c.line })));
}

/** The same recipients with their names, for the quote journey to greet
 * a campaign recipient who is not a lead (a contact or a client). */
export function campaignPeople(s: Pick<CampaignsSlice, "brokerCampaigns">)
  : (QuoteLink & { name: string })[] {
  return allCampaigns(s).flatMap((c) => c.recipients.map((r) =>
    ({ leadId: r.id, campaignId: c.id, line: c.line, name: r.name })));
}
