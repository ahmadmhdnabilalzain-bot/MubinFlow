import { brokerBook, BROKER_TODAY, type BrokerBook }
  from "../broker-commission/source";
import { addDays, diffDays } from "../broker-premiums/source";

/**
 * Documents that expire, read from the dates in the broker data set:
 * Emirates IDs and residence visas (clients and group medical members)
 * and vehicle registrations. Pure; the day is an input (the demo's
 * today). The trade licences of company clients carry no expiry date in
 * the data set, so none is listed. The product tracks the date the
 * company entered, so a renewal is not missed; it states no rule of
 * any authority.
 */
export type DocKind = "emirates-id" | "visa" | "registration";

export const KIND_WORD: Record<DocKind, string> = {
  "emirates-id": "Emirates ID", visa: "Residence visa",
  registration: "Vehicle registration" };

/** The window for "expiring soon", in days. */
export const WINDOW_DAYS = 30;

export interface ExpiryItem {
  /** Stable: `<kind>:<owner>`. */
  id: string;
  kind: DocKind;
  clientId: string;
  clientName: string;
  /** Whose paper it is: a person, or a car's plate. */
  subject: string;
  expiresOn: string;
  /** Days from today: negative once it has expired. */
  days: number;
  handler: string;
  /** The producer or handler of the signed-in demo seat. */
  mine: boolean;
  channel: "call" | "sms" | "email" | "whatsapp";
}

export interface ExpiryLists {
  expiring: ExpiryItem[];
  expired: ExpiryItem[];
}

const ME = "PR-01";

/** Every paper expiring within the window or already expired. */
export function expiryItems(book: BrokerBook = brokerBook(),
  today: string = book.today ?? BROKER_TODAY): ExpiryItem[] {
  const clients = new Map(book.clients.map((c) => [c.id, c]));
  const out: ExpiryItem[] = [];
  const add = (kind: DocKind, key: string, clientId: string,
    subject: string, expiresOn: string | undefined): void => {
    const c = clients.get(clientId);
    if (c === undefined || expiresOn === undefined) return;
    const days = diffDays(today, expiresOn);
    if (days > WINDOW_DAYS) return;
    out.push({ id: `${kind}:${key}`, kind, clientId, subject,
      clientName: c.name, expiresOn, days, handler: c.handler,
      mine: c.handler === ME || c.producer === ME,
      channel: c.preferredChannel });
  };
  for (const c of book.clients) {
    add("emirates-id", c.id, c.id, c.name, c.emiratesIdExpiry);
    add("visa", c.id, c.id, c.name, c.visaExpiry);
  }
  for (const m of book.members) {
    if (m.leftOn !== undefined) continue;
    add("emirates-id", m.id, m.companyId, m.name, m.emiratesIdExpiry);
    add("visa", m.id, m.companyId, m.name, m.visaExpiry);
  }
  for (const v of book.vehicles) {
    add("registration", v.id, v.ownerId, `${v.make} ${v.model}, ${v.plate}`,
      v.registrationExpiry);
  }
  return out.sort((a, b) => a.days - b.days || a.id.localeCompare(b.id));
}

export function listsOf(items: readonly ExpiryItem[]): ExpiryLists {
  return { expiring: items.filter((i) => i.days >= 0),
    expired: items.filter((i) => i.days < 0) };
}

/** The day word: "in 12 days", "today", "3 days ago". */
export function whenWords(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

/** The reminder to the client (a simulated message, never sent). */
export function reminderText(i: ExpiryItem, onWords: string): string {
  const what = KIND_WORD[i.kind].toLowerCase();
  return `Hello ${i.clientName.split(" ")[0] ?? ""}, the ${what} of ` +
    `${i.subject} ${i.days < 0 ? "expired" : "expires"} on ${onWords}. ` +
    "Please send us the renewed copy so your cover stays in order. " +
    "Demo message, not sent.";
}

/** The task for the handler (a line on the page and in To-do). */
export function taskText(i: ExpiryItem): string {
  return `${i.days < 0 ? "Expired" : "Expiring"}: ${KIND_WORD[i.kind]}, ` +
    `${i.subject} (${i.clientName})`;
}

export { addDays };
