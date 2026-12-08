import { LINK_TOKEN } from "../b3/links";

/**
 * The public quote journey (broker edition): a prospect opens a link
 * from a campaign message and gets quotes with no account. Two kinds:
 * an open link per line (`#/get-quote/motor`) and a personal link per
 * lead (`#/get-quote/<token>`). The token is worked out from the lead,
 * the campaign and the line (no clock, no random), so a reload gives
 * the same link; it carries no personal data.
 */
export const QUOTE_SECTION = "get-quote";

export type QuoteLine = "motor" | "health" | "home" | "fleet"
  | "group-medical" | "property";

export const QUOTE_LINES: readonly QuoteLine[] = [
  "motor", "health", "home", "fleet", "group-medical", "property"];

export interface QuoteLink {
  leadId: string;
  campaignId: string | null;
  line: QuoteLine;
}

const hex8 = (text: string, seed: number): string => {
  let h = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
};

/** The personal link token of a lead for one line of cover. */
export function quoteToken(link: QuoteLink): string {
  const key = `${link.leadId}|${link.campaignId ?? "-"}|${link.line}`;
  const token = "qte_" + [1, 2, 3, 4].map((n) => hex8(key, n * 613))
    .join("");
  return LINK_TOKEN.test(token) ? token : "qte_" + "0".repeat(32);
}

/** The address of a personal link, or of the open link of a line. */
export const quoteHref = (tokenOrLine: string): string =>
  `#/${QUOTE_SECTION}/${tokenOrLine}`;

/** Which of the known links a token belongs to, or null. */
export function linkOfToken(token: string,
  known: readonly QuoteLink[]): QuoteLink | null {
  return known.find((l) => quoteToken(l) === token) ?? null;
}
