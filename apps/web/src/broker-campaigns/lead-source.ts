/**
 * What a lead made by the quote journey is created with, so the sales
 * pages can say where it came from: source "campaign" and the first
 * note line "Campaign: <name>" for a personal or campaign link, or
 * source "website" and "Online, open link" for an open link. The sales
 * lead page reads that first line (its journeySource).
 */
export interface JourneySource { source: string; note: string }

export function journeyLeadSource(campaignName: string | null)
  : JourneySource {
  return campaignName === null
    ? { source: "website", note: "Online, open link" }
    : { source: "campaign", note: `Campaign: ${campaignName}` };
}
