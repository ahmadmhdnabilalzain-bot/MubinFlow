import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { fils } from "@payroll/engine";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { crmStart } from "../../src/crm/start";
import { readyToPlace } from "../../src/crm/issue-logic";
import { reduceCrm, type CrmHost } from "../../src/crm/state";
import { world } from "../../src/crm/world";
import { clientPathDecision, type ClientViewer }
  from "../../src/broker-client/access";
import { clientScope } from "../../src/broker-client/scope";
import { deskOf } from "../../src/broker-quotes/desk";
import { metaOf, quoteOf } from "../../src/broker-quotes/model";
import { optionFor, panel } from "../../src/broker-quotes/panel";
import { brokerBook } from "../../src/broker-quotes/source";
import {
  BQ_INITIAL, reduceBq, type BqState, type BrokerQuotesSlice,
} from "../../src/broker-quotes/state";
import { acceptByClient, clientQuotes } from "../../src/broker-portal/quotes";
import {
  accept, addOption, create, issue, setRecommended, share, type MotorRisk,
  type Quotation,
} from "../../src/quotebuilder";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * The client's own quotation (broker edition): the client sees only
 * their own household's shared quotations, may accept an open one in
 * their own app, and the acceptance reaches the sales desk exactly as
 * the staff accept does. An expired one cannot be accepted.
 */
const book = brokerBook();
const TODAY = "2026-10-27";
const ME = "cli-053";
const OTHER = "cli-001";
const risk: MotorRisk = { line: "motor", vehicleClass: "sedan",
  valueFils: fils(7_000_000n), year: 2024, use: "private", driverAge: 35,
  yearsNoClaim: 2, cover: "comprehensive", emirate: "dubai" };

function quote(id: string, who: string, o: { shared?: boolean;
  until?: string } = {}): Quotation {
  const picks = panel().motor.slice(0, 3).map((t) => t.insurerId);
  let q = create({ id, clientRef: who, risk, createdOn: TODAY });
  for (const p of picks) {
    q = addOption(q, optionFor(id, risk, p, 2026)!);
  }
  q = setRecommended(q, q.options[1]!.id);
  q = issue(q, { on: o.until === undefined ? TODAY : "2026-10-01",
    validUntil: o.until ?? "2026-11-12" });
  return o.shared === false ? q : share(q, { on: TODAY, channel: "email" });
}

const store = (...qs: Quotation[]): BqState => qs.reduce((s, q) =>
  reduceBq<BrokerQuotesSlice>({ brokerQuotes: s }, { type: "bq-put",
    step: "issue", q, by: "emp-001", on: TODAY }).brokerQuotes,
BQ_INITIAL);
const mine = (): ReadonlySet<string> => clientScope(book, ME).personIds;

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

describe("the acceptance reaches the sales desk", () => {
  beforeEach(() => {
    const r = resolvePack(PACKS["sahra"]!);
    if (!r.ok) throw new Error(JSON.stringify(r.problems));
    setTenantConfig(r.config as TenantConfig);
  });
  afterEach(() => setTenantConfig(null));
  const client = (id: string | null): CrmHost => ({ role: "employee",
    seatGrants: [], readOnly: false, clientId: id, crm: crmStart() });
  const ready = (s: CrmHost) => readyToPlace(world(s.crm),
    s.crm.placements ?? []);
  const accepted = (): { q: Quotation; s: BqState } => {
    const s = store(quote("bq-0001", ME));
    return { q: quoteOf(s, "bq-0001")!, s };
  };

  it("the client's own accept puts the work at binding", () => {
    const { q, s } = accepted();
    const d = deskOf(q, q.options[1]!, metaOf(s, q.id), `client:${ME}`,
      TODAY, ME);
    const s0 = client(ME);
    const s1 = reduceCrm(s0, d.accept);
    expect(ready(s1)).toHaveLength(ready(s0).length + 1);
    const opp = ready(s1).find((x) => x.opp.id === "bq-opp-bq-0001")!;
    expect(opp.opp.stage).toBe("binding");
    expect(opp.quote.current.lines[0]!.description)
      .toContain(q.options[1]!.insurerName);
  });

  it("a client cannot send it for anyone else, or without saying so", () => {
    const { q, s } = accepted();
    const forOther = deskOf(q, q.options[0]!, metaOf(s, q.id), "client:x",
      TODAY, OTHER);
    const s0 = client(ME);
    expect(reduceCrm(s0, forOther.accept)).toBe(s0);
    const plain = deskOf(q, q.options[0]!, metaOf(s, q.id), "client:x",
      TODAY);
    expect(reduceCrm(s0, plain.accept)).toBe(s0);
    // A client seat has no other desk step: a plain CRM write is refused.
    const note = { type: "crm-attach" as const, recordKind:
      "opportunity" as const, recordId: "opp-001", kind: "x",
    name: "x.pdf", by: "client:x", on: TODAY };
    expect(reduceCrm(s0, note)).toBe(s0);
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
