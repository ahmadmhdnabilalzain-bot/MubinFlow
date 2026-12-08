import type { Book } from "../broker-links/book-rules";
import type { World } from "./model";

/**
 * The desk as one salesperson sees it (broker edition, OB1): their own
 * leads and opportunities, and everything about the clients in their
 * book. A record shows when the person owns it, or when it hangs off a
 * company that is a client in the book (the desk names a client's company
 * "b-comp-<client id>"). Quotations, renewals, tasks, attachments and
 * timeline lines follow the record they belong to. A seat that sees all
 * gets the world as it is. Pure.
 */
const CLIENT_OF = /^b-comp-(.+)$/;
const clientOf = (companyId: string | null): string | null =>
  CLIENT_OF.exec(companyId ?? "")?.[1] ?? null;

/** An opportunity a client made by accepting a quotation in their own
 * app is owned by "client:<id>": it belongs to that client's book. */
const CLIENT_SEAT = /^client:(.+)$/;
const madeByBookClient = (b: Book, owner: string): boolean =>
  b.client(CLIENT_SEAT.exec(owner)?.[1]);

export function restrictWorld(w: World, b: Book): World {
  if (b.all) return w;
  const company = new Set(w.companies.filter((c) => b.owns(c.owner) ||
    b.client(clientOf(c.id))).map((c) => c.id));
  const onCompany = (id: string | null): boolean =>
    id !== null && company.has(id);
  const leads = w.leads.filter((l) => b.owns(l.owner) ||
    onCompany(l.companyId));
  const opps = w.opps.filter((o) => b.owns(o.owner) ||
    madeByBookClient(b, o.owner) || onCompany(o.companyId));
  const oppIds = new Set(opps.map((o) => o.id));
  const quotes = w.quotes.filter((q) => oppIds.has(q.oppId));
  const renewals = w.renewals.filter((r) => oppIds.has(r.oppId) ||
    b.owns(r.owner));
  const contacts = w.contacts.filter((c) => b.owns(c.owner) ||
    onCompany(c.companyId));
  const companies = w.companies.filter((c) => company.has(c.id));
  const seen: Record<string, Set<string>> = {
    lead: new Set(leads.map((x) => x.id)),
    opportunity: oppIds,
    quote: new Set(quotes.map((x) => x.id)),
    renewal: new Set(renewals.map((x) => x.id)),
    contact: new Set(contacts.map((x) => x.id)),
    company };
  const on = (kind: string, id: string): boolean =>
    seen[kind]?.has(id) === true;
  return { companies, contacts, leads, opps, quotes, renewals,
    activities: w.activities.filter((a) => b.owns(a.owner) ||
      on(a.recordKind, a.recordId)),
    attachments: w.attachments.filter((a) => on(a.recordKind, a.recordId)),
    events: w.events.filter((e) => on(e.recordKind, e.recordId)) };
}
