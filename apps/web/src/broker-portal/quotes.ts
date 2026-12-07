import type { Fils } from "@payroll/engine";
import {
  QuoteBuilderError, accept, totals, type Quotation,
} from "../quotebuilder";
import { deskOf } from "../broker-quotes/desk";
import type { Desk } from "../broker-quotes/useBq";
import { allQuotes, metaOf, pastDay } from "../broker-quotes/model";
import type { BqAction, BqState } from "../broker-quotes/state";
import { ADD_ON_WORD } from "../broker-quotes/words";

/**
 * The client's quotations (broker edition). What the client app shows
 * of a quotation the handler shared, in plain records that carry no
 * commission, no insurer fees, no staff and no internal note: a page
 * cannot show what these types do not hold. Only the client's own
 * household's quotations come out (`ownerIds`); another client's is
 * never copied in. Pure: reads its arguments only (no clock).
 */
export interface PortalOption {
  id: string;
  /** "A", "B", "C": how the client names it ("option B"). */
  letter: string;
  insurerName: string;
  product: string;
  excessFils: Fils;
  addOns: readonly { name: string; priceFils: Fils }[];
  /** Benefit lines (medical), as the quotation lists them. */
  terms: readonly string[];
  /** Premium with the chosen add-ons, before VAT. */
  premiumFils: Fils;
  /** The broker's fee the client is billed, before VAT (often zero). */
  feeFils: Fils;
  vatFils: Fils;
  totalFils: Fils;
  recommended: boolean;
}

/** `open`: waiting for the client. `expired`: past its day, cannot be
 * accepted. `accepted`: chosen (by the client or told to the handler). */
export type PortalQuoteState = "open" | "expired" | "accepted";

export interface PortalQuote {
  id: string;
  version: number;
  line: "motor" | "medical";
  state: PortalQuoteState;
  validUntil: string | null;
  options: readonly PortalOption[];
  chosen: { letter: string; insurerName: string; at: string;
    channel: string } | null;
}

const LETTERS = ["A", "B", "C"] as const;

function optionsOf(q: Quotation): PortalOption[] {
  const t = totals(q);
  return q.options.map((o, i) => {
    const x = t.find((y) => y.optionId === o.id)!;
    return { id: o.id, letter: LETTERS[i] ?? String(i + 1),
      insurerName: o.insurerName, product: o.product, excessFils: o.excess,
      addOns: o.addOns.filter((a) => a.included).map((a) =>
        ({ name: ADD_ON_WORD[a.code], priceFils: a.price })),
      terms: o.terms, premiumFils: (x.premium + x.addOns) as Fils,
      feeFils: x.brokerFee, vatFils: x.vat, totalFils: x.total,
      recommended: q.recommendedId === o.id };
  });
}

/** The state a client sees, or null when the client sees nothing: a
 * draft, an issued one not yet shared, and a declined one stay with the
 * broker. A shared one past its day reads as expired. */
function stateOf(q: Quotation, today: string): PortalQuoteState | null {
  if (q.status === "accepted") return "accepted";
  if (q.status === "expired") return q.shares.length > 0 ? "expired" : null;
  if (q.status === "shared") return pastDay(q, today) ? "expired" : "open";
  return null;
}

/** The household's own quotations the handler shared (or that were
 * accepted), newest first. Never another client's. */
export function clientQuotes(bq: BqState, ownerIds: ReadonlySet<string>,
  today: string): PortalQuote[] {
  const out: PortalQuote[] = [];
  for (const { q } of allQuotes(bq)) {
    if (!ownerIds.has(q.clientRef)) continue;
    const state = stateOf(q, today);
    if (state === null) continue;
    const options = optionsOf(q);
    const took = q.acceptance === null ? undefined
      : options.find((o) => o.id === q.acceptance!.optionId);
    out.push({ id: q.id, version: q.version, line: q.risk.line, state,
      validUntil: q.validUntil, options,
      chosen: q.acceptance === null || took === undefined ? null
        : { letter: took.letter, insurerName: took.insurerName,
          at: q.acceptance.at, channel: q.acceptance.channel } });
  }
  return out;
}

/** What accepting an option does: the quotation's own step (so it
 * reads accepted, with the time and the channel "Client app") and the
 * same desk step the staff accept sends, so the work reaches Bind and
 * issue. */
export type ClientAccept =
  | { ok: true; put: BqAction; desk: Desk["accept"] }
  | { ok: false; reason: "NOT_YOURS" | "EXPIRED" | "NOT_OPEN" |
    "NO_OPTION" };

export function acceptByClient(bq: BqState, ownerIds: ReadonlySet<string>,
  clientId: string, quoteId: string, optionId: string, today: string)
  : ClientAccept {
  const row = allQuotes(bq).find((r) => r.q.id === quoteId);
  if (row === undefined || !ownerIds.has(row.q.clientRef)) {
    return { ok: false, reason: "NOT_YOURS" };
  }
  const q = row.q;
  if (pastDay(q, today) || q.status === "expired") {
    return { ok: false, reason: "EXPIRED" };
  }
  const o = q.options.find((x) => x.id === optionId);
  if (o === undefined) return { ok: false, reason: "NO_OPTION" };
  const by = `client:${clientId}`;
  const at = `${today}T09:00`;
  let next: Quotation;
  try {
    next = accept(q, { optionId, at, channel: "portal" });
  } catch (e) {
    if (!(e instanceof QuoteBuilderError)) throw e;
    return { ok: false, reason: e.code === "QUOTE_EXPIRED" ? "EXPIRED"
      : "NOT_OPEN" };
  }
  const meta = metaOf(bq, q.id);
  const desk = deskOf(q, o, meta, by, today, clientId);
  const put: BqAction = { type: "bq-put", step: "accept", q: next, meta,
    by, on: today, detail: "By Client app.",
    ...(meta.oppId === null ? {} : { bind: { oppId: meta.oppId,
      quoteId: q.id, optionId, insurerId: o.insurerId, at,
      channel: "portal" } }) };
  return { ok: true, put, desk: desk.accept };
}
