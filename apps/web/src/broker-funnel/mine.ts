import type { Book } from "../broker-book/rule";
import type { Journey } from "./types";

/**
 * Is this online buyer in the seat's book (broker-book, OB2)? A buyer
 * belongs to whoever holds the lead behind the journey (a personal link
 * names it, else the lead the journey made) or, once bought, the
 * client. One nobody holds yet is for the seats that see everything.
 * Pure.
 */
export function inBook(book: Book,
  leads: readonly { id: string; owner: string }[], j: Journey): boolean {
  if (book.all) return true;
  const lead = leads.find((l) => l.id === (j.leadId ?? `b-lead-fn-${j.id}`));
  return (lead !== undefined && lead.owner !== "" && book.owns(lead.owner))
    || (j.clientId !== null && book.client(j.clientId));
}
