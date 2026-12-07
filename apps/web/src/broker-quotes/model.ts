import type { Quotation } from "../quotebuilder";
import { totals } from "../quotebuilder";
import { seedQuotations } from "./seed";
import { brokerBook } from "./source";
import type { Book, Staffing } from "../broker-book/rule";
import { SLOT_EMP, type StaffSlot } from "../broker-book/staff";
import type { BqMeta, BqState, BqTemplate } from "./state";

/**
 * What every screen reads: the data set's quotations with the store's
 * copies on top, newest first. Pure selectors; W3 (binding) and W2
 * (renewals) read these too.
 */
export interface QuoteRow {
  q: Quotation;
  meta: BqMeta;
  clientName: string;
}

const seeded = (() => {
  let cache: ReturnType<typeof seedQuotations> | null = null;
  return () => {
    if (cache === null) cache = seedQuotations(brokerBook());
    return cache;
  };
})();

export function clientName(ref: string): string {
  if (ref.startsWith("prospect:")) return `${ref.slice(9)} (prospect)`;
  return brokerBook().clients.find((c) => c.id === ref)?.name ?? ref;
}

export function metaOf(s: BqState, id: string): BqMeta {
  return s.meta[id] ?? { oppId: seeded().oppOf[id] ?? null,
    renewOf: null, by: "PR-01" };
}

export function quoteOf(s: BqState, id: string): Quotation | null {
  return s.quotes[id] ?? seeded().quotes.find((q) => q.id === id) ?? null;
}

export function allQuotes(s: BqState): QuoteRow[] {
  const ids = new Set<string>();
  const out: Quotation[] = [];
  for (const q of [...Object.values(s.quotes), ...seeded().quotes]) {
    if (ids.has(q.id)) continue;
    ids.add(q.id);
    out.push(s.quotes[q.id] ?? q);
  }
  const mine = (q: Quotation): number => q.id in s.quotes ? 0 : 1;
  return out.sort((a, b) => b.createdOn.localeCompare(a.createdOn) ||
    mine(a) - mine(b) || b.id.localeCompare(a.id)).map((q) => ({ q,
    meta: metaOf(s, q.id), clientName: clientName(q.clientRef) }));
}

/**
 * Is this quotation in the seat's book (broker-book, OB1)? It is when
 * its client is, when the person made it, or when it is about a sales
 * opportunity they own. A prospect with no owner is the manager's.
 */
export function quoteInBook(b: Book, st: Staffing, r: QuoteRow): boolean {
  if (b.all) return true;
  const ref = r.q.clientRef;
  if (!ref.startsWith("prospect:") && b.client(ref)) return true;
  if (b.owns(r.meta.by) || b.slot(r.meta.by as StaffSlot)) return true;
  const id = r.meta.oppId;
  const opp = id === null ? undefined
    : brokerBook().opportunities.find((o) => o.id === id);
  return opp !== undefined &&
    b.owns(st.oppOwner(`b-${opp.id}`) ?? SLOT_EMP[opp.owner]);
}

/** The figure a list shows: the recommended option's total. */
export function headline(q: Quotation) {
  const t = totals(q);
  return t.find((x) => x.optionId === q.recommendedId) ?? t[0] ?? null;
}

/** Quotations still open (issued or shared) and past their day. */
export const pastDay = (q: Quotation, today: string): boolean =>
  (q.status === "issued" || q.status === "shared") &&
  q.validUntil !== null && today > q.validUntil;

export const nextId = (s: BqState): string =>
  `bq-${String(s.next).padStart(4, "0")}`;

export const templatesOf = (s: BqState, built: readonly BqTemplate[]):
  BqTemplate[] => [...built, ...s.templates];

/** Opportunities a client acceptance moved to binding (W3 reads). */
export const bindingOf = (s: BqState, oppId: string) =>
  s.binding[oppId] ?? null;

/** One piece of pending work, for a Home or To-do (BROKER-STATES.md). */
export interface Waiting {
  id: string;
  /** The seat that acts next: producers are the employee seat. */
  seat: "employee" | "manager" | "gm";
  text: string;
  href: string;
}

/**
 * Quotations waiting for someone, by seat: an open one waits for the
 * client (the producer follows up; past its day it needs a new version),
 * an accepted one waits for the producer to place the cover (W3). The
 * Homes (J1) list these.
 */
export function waitingFor(s: BqState, today: string): Waiting[] {
  const out: Waiting[] = [];
  for (const { q, clientName: who } of allQuotes(s)) {
    const href = `#/broker/quotes/${q.id}`;
    if (pastDay(q, today)) {
      out.push({ id: q.id, seat: "employee", href,
        text: `${q.id} for ${who} is past its day: new version or expire` });
    } else if (q.status === "issued" || q.status === "shared") {
      out.push({ id: q.id, seat: "employee", href,
        text: `${q.id} for ${who} is waiting for the client` });
    } else if (q.status === "accepted") {
      const o = metaOf(s, q.id).oppId;
      if (o === null || s.binding[o] !== undefined) {
        out.push({ id: q.id, seat: "employee", href,
          text: `${q.id} for ${who} was accepted: place the cover` });
      }
    }
  }
  return out;
}
