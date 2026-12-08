import type { QuoteLine } from "../broker-funnel/link";
import { quoteHref, quoteToken } from "../broker-funnel/link";
import type { Person } from "./model";
import { handlerWord } from "./people";

/**
 * The message of a campaign: plain words with three merge fields,
 * {first name}, {link} and {handler}, filled from each person. Nothing
 * else in curly brackets is allowed, so a typo is caught before a send.
 */
export const FIELDS = ["{first name}", "{link}", "{handler}"] as const;

const FIELD = /\{([^{}]*)\}/g;

/** Merge fields in the text that are not one of the three. */
export function unknownFields(body: string): string[] {
  return [...body.matchAll(FIELD)].map((m) => m[0])
    .filter((f) => !FIELDS.includes(f as typeof FIELDS[number]));
}

export const hasLink = (body: string): boolean => body.includes("{link}");

/** The personal link of one person for a campaign and a line. */
export const personalLink = (p: Person, campaignId: string,
  line: QuoteLine): string =>
  quoteHref(quoteToken({ leadId: p.id, campaignId, line }));

/** A letter that starts a sentence is a capital, so a merge field that
 * says "your account handler" reads right after a full stop. */
const sentenceCase = (text: string): string =>
  text.replace(/(^|[.!?]\s+)([a-z])/g, (_all, lead: string, c: string) =>
    lead + c.toUpperCase());

export function renderMessage(body: string, p: Person, link: string)
  : string {
  return sentenceCase(body.replace(FIELD, (all, name: string) => {
    switch (name.trim().toLowerCase()) {
      case "first name": return p.firstName === "" ? "there" : p.firstName;
      case "link": return link;
      case "handler": return handlerWord(p.owner);
      default: return all;
    }
  }));
}
