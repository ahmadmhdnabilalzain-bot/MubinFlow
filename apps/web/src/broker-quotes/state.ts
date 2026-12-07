import type { Quotation, QuoteRisk } from "../quotebuilder";

/**
 * Quotations in the demo store (broker edition, module
 * `broker-quotes`). The data set's own quotations are read from it and
 * are not copied here; this slice holds the ones the producer makes or
 * changes (a changed seeded quotation is copied in whole, by id, and
 * the copy wins), the saved templates, and which opportunities a
 * client acceptance moved to binding. W3 reads `binding` from here.
 * Append only: every step names who and the demo's date, and has an
 * undo that puts the earlier copy back.
 */
export interface BqMeta {
  /** The opportunity the quotation is on, when there is one. */
  oppId: string | null;
  /** The policy a renewal quotation renews. */
  renewOf: string | null;
  /** The sales desk's opportunity the quotation is made for. */
  crmOppId?: string | null | undefined;
  by: string;
}

/** A client acceptance: the opportunity is ready to bind. */
export interface BqBinding {
  oppId: string;
  quoteId: string;
  optionId: string;
  insurerId: string;
  at: string;
  channel: string;
}

export interface BqTemplate {
  id: string;
  name: string;
  line: "motor" | "medical";
  risk: QuoteRisk;
  /** Motor: insurer ids. Medical: plan ids. Offered when eligible. */
  picks: readonly string[];
  builtIn: boolean;
}

export type BqStep = "create" | "save" | "issue" | "share" | "revise" |
  "accept" | "decline" | "expire";

export interface BqState {
  quotes: Record<string, Quotation>;
  meta: Record<string, BqMeta>;
  templates: BqTemplate[];
  binding: Record<string, BqBinding>;
  /** Next number for a new quotation's id. */
  next: number;
}

export interface BrokerQuotesSlice { brokerQuotes: BqState }

export type BqAction =
  | { type: "bq-put"; step: BqStep; q: Quotation; meta?: BqMeta;
    by: string; on: string; detail?: string; bind?: BqBinding }
  | { type: "bq-undo"; id: string; prev: Quotation | null;
    unbindOpp?: string }
  | { type: "bq-template-add"; t: BqTemplate; by: string; on: string }
  | { type: "bq-template-delete"; id: string; by: string; on: string };

export const BQ_INITIAL: BqState = { quotes: {}, meta: {},
  templates: [], binding: {}, next: 1 };

/** The next number once `id` is in the store: a quotation issued
 * straight from the builder (never saved as a draft) takes its number
 * too, so the next one never reuses it. */
export function nextAfter(next: number, id: string): number {
  const n = /^bq-(\d+)$/.exec(id);
  return n === null ? next : Math.max(next, Number(n[1]) + 1);
}

export function reduceBq<S extends BrokerQuotesSlice>(s: S, a: BqAction): S {
  const b = s.brokerQuotes;
  const put = (x: BqState): S => ({ ...s, brokerQuotes: x });
  switch (a.type) {
    case "bq-put":
      return put({ ...b, quotes: { ...b.quotes, [a.q.id]: a.q },
        meta: a.meta === undefined ? b.meta
          : { ...b.meta, [a.q.id]: a.meta },
        binding: a.bind === undefined ? b.binding
          : { ...b.binding, [a.bind.oppId]: a.bind },
        next: nextAfter(b.next, a.q.id) });
    case "bq-undo": {
      const quotes = { ...b.quotes };
      const meta = { ...b.meta };
      if (a.prev === null) {
        delete quotes[a.id];
        delete meta[a.id];
      } else quotes[a.id] = a.prev;
      const binding = { ...b.binding };
      if (a.unbindOpp !== undefined) delete binding[a.unbindOpp];
      return put({ ...b, quotes, meta, binding });
    }
    case "bq-template-add":
      return put({ ...b, templates: [...b.templates, a.t] });
    case "bq-template-delete":
      return put({ ...b, templates: b.templates.filter((t) =>
        t.id !== a.id) });
  }
}
