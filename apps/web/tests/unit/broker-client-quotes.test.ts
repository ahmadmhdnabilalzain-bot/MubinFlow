import { describe, expect, it } from "vitest";
import { clientPathDecision, type ClientViewer }
  from "../../src/broker-client/access";
import { clientScope } from "../../src/broker-client/scope";
import { quoteOf } from "../../src/broker-quotes/model";
import { reduceBq, type BrokerQuotesSlice }
  from "../../src/broker-quotes/state";
import { acceptByClient, clientQuotes } from "../../src/broker-portal/quotes";
import { accept } from "../../src/quotebuilder";
import {
  OTHER, ME, TODAY, book, mine, quote, store,
} from "../helpers/bq-quotes";

/**
 * The client's own quotation (broker edition): the client sees only
 * their own household's shared quotations, may accept an open one in
 * their own app, and the acceptance reaches the sales desk exactly as
 * the staff accept does. An expired one cannot be accepted.
 */

describe("which quotations the client sees", () => {
  it("shows a shared quotation with its options side by side", () => {
    const r = clientQuotes(store(quote("bq-0001", ME)), mine(), TODAY);
    expect(r).toHaveLength(1);
    const q = r[0]!;
    expect(q.state).toBe("open");
    expect(q.options.map((o) => o.letter)).toEqual(["A", "B", "C"]);
    expect(q.options.filter((o) => o.recommended).map((o) => o.letter))
      .toEqual(["B"]);
    for (const o of q.options) {
      expect(o.totalFils).toBe(o.premiumFils + o.feeFils + o.vatFils);
    }
  });

  it("never shows another client's quotation, nor an unshared one", () => {
    const s = store(quote("bq-0001", OTHER), quote("bq-0002", ME,
      { shared: false }));
    expect(clientQuotes(s, mine(), TODAY)).toEqual([]);
    expect(clientQuotes(s, clientScope(book, OTHER).personIds, TODAY)
      .map((x) => x.id)).toEqual(["bq-0001"]);
  });

  it("carries no staff, commission or internal field", () => {
    const text = JSON.stringify(clientQuotes(
      store(quote("bq-0001", ME)), mine(), TODAY), (_k, v) =>
      typeof v === "bigint" ? v.toString() : v);
    for (const w of [/commission/i, /producer/i, /handler/i, /notes/i,
      /\bby\b/]) expect(text).not.toMatch(w);
  });

  it("reads a quotation past its day as expired", () => {
    const r = clientQuotes(store(quote("bq-0001", ME,
      { until: "2026-10-20" })), mine(), TODAY);
    expect(r[0]!.state).toBe("expired");
  });
});

describe("the client accepts", () => {
  it("records time, channel Client app, and an accepted state", () => {
    const s = store(quote("bq-0001", ME));
    const r = acceptByClient(s, mine(), ME, "bq-0001",
      quoteOf(s, "bq-0001")!.options[1]!.id, TODAY);
    expect(r.ok).toBe(true);
    if (!r.ok || r.put.type !== "bq-put") throw new Error("not ok");
    const next = reduceBq<BrokerQuotesSlice>({ brokerQuotes: s }, r.put)
      .brokerQuotes;
    const q = quoteOf(next, "bq-0001")!;
    expect(q.status).toBe("accepted");
    expect(q.acceptance).toMatchObject({ channel: "portal",
      at: `${TODAY}T09:00` });
    const seen = clientQuotes(next, mine(), TODAY)[0]!;
    expect(seen.state).toBe("accepted");
    expect(seen.chosen?.letter).toBe("B");
  });

  it("refuses another client's quotation, an expired one and a bad option",
    () => {
      const s = store(quote("bq-0001", OTHER), quote("bq-0002", ME,
        { until: "2026-10-20" }), quote("bq-0003", ME));
      const opt = (id: string) => quoteOf(s, id)!.options[0]!.id;
      expect(acceptByClient(s, mine(), ME, "bq-0001", opt("bq-0001"),
        TODAY)).toEqual({ ok: false, reason: "NOT_YOURS" });
      expect(acceptByClient(s, mine(), ME, "bq-0002", opt("bq-0002"),
        TODAY)).toEqual({ ok: false, reason: "EXPIRED" });
      expect(acceptByClient(s, mine(), ME, "bq-0003", "nope", TODAY))
        .toEqual({ ok: false, reason: "NO_OPTION" });
    });

  it("cannot accept twice", () => {
    const s = store(accept(quote("bq-0001", ME), { optionId: quote(
      "bq-0001", ME).options[0]!.id, at: `${TODAY}T09:00`,
    channel: "phone" }));
    expect(acceptByClient(s, mine(), ME, "bq-0001",
      quoteOf(s, "bq-0001")!.options[0]!.id, TODAY))
      .toEqual({ ok: false, reason: "NOT_OPEN" });
  });
});

describe("the route map opens the quotation page", () => {
  const v = (): ClientViewer => ({ scope: clientScope(book, ME),
    broker: true });
  const at = (...rest: string[]) => ({ section: "client" as const, rest });

  it("opens the list and a quotation id, and nothing odd", () => {
    expect(clientPathDecision(v(), at("quotes")).allowed).toBe(true);
    expect(clientPathDecision(v(), at("quotes", "bq-0001")).allowed)
      .toBe(true);
    expect(clientPathDecision(v(), at("quotes", "qt-012")).allowed)
      .toBe(true);
    expect(clientPathDecision(v(), at("quotes", "xc-0001")))
      .toEqual({ allowed: false, reason: "NOT_YOURS" });
    expect(clientPathDecision(v(), at("quotes", "edit")))
      .toEqual({ allowed: false, reason: "UNKNOWN_WORD" });
  });
});
