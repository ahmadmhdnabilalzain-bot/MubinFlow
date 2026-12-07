import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import {
  accept, addOption, create, issue, revise, totals, vatOf,
  type MedicalRisk, type MotorRisk,
} from "../../src/quotebuilder";
import {
  classOf, emirateKey, motorTables,
} from "../../src/broker-quotes/adapter";
import {
  allQuotes, headline, nextId, pastDay, quoteOf,
} from "../../src/broker-quotes/model";
import {
  BUILT_IN_TEMPLATES, medicalResults, motorResults, optionFor, panel,
} from "../../src/broker-quotes/panel";
import {
  bandOf, medicalRiskOf, membersOf, motorRiskOf, yearsBetween,
} from "../../src/broker-quotes/risk";
import { seedQuotations } from "../../src/broker-quotes/seed";
import { brokerBook, BROKER_TODAY, MOTOR_EXTRAS }
  from "../../src/broker-quotes/source";
import {
  BQ_INITIAL, reduceBq, type BqState, type BrokerQuotesSlice,
} from "../../src/broker-quotes/state";
import { explainOption } from "../../src/broker-quotes/explain";
import { quotationDoc } from "../../src/broker-quotes/docs";

const book = brokerBook();
const YEAR = 2026;
const motor: MotorRisk = { line: "motor", vehicleClass: "sedan",
  valueFils: fils(7_000_000n), year: 2024, use: "private", driverAge: 35,
  yearsNoClaim: 2, cover: "comprehensive", emirate: "dubai" };
const family: MedicalRisk = { line: "medical", emirate: "dubai",
  kind: "individual", members: [
    { ageBand: "36-45", relation: "self" },
    { ageBand: "36-45", relation: "spouse" },
    { ageBand: "0-17", relation: "child" }] };

describe("the adapter from the data set's rating facts", () => {
  it("makes a table for every motor insurer, with its own name", () => {
    const t = panel().motor;
    expect(t.map((x) => x.insurerId).sort()).toEqual(
      book.rating.motor.map((m) => m.insurerId).sort());
    expect(t.every((x) => x.insurerName.includes("Demo"))).toBe(true);
  });

  it("maps vehicle classes and emirates", () => {
    expect(classOf("saloon")).toBe("sedan");
    expect(classOf("sports")).toBe("luxury");
    expect(classOf("suv")).toBe("suv");
    expect(emirateKey("Abu Dhabi")).toBe("abu_dhabi");
  });

  it("builds contiguous value bands from the upper bounds", () => {
    const t = panel().motor[0]!;
    const bands = t.bands["sedan"]!;
    expect(bands[0]!.minFils).toBe(0n);
    expect(bands[1]!.minFils).toBe(bands[0]!.maxFils);
    expect(bands.at(-1)!.maxFils).toBeNull();
  });

  it("makes an individual and a group plan from each data-set plan", () => {
    const plans = panel().medical;
    expect(plans.length).toBe(book.rating.medical.length * 2);
    const g = plans.filter((p) => p.segment === "group");
    expect(g.every((p) => p.minMembers === 5 &&
      p.groupDiscounts.length === 3)).toBe(true);
  });

  it("skips an insurer it has no extras for", () => {
    expect(motorTables(book.rating, book.insurers, {})).toEqual([]);
    expect(Object.keys(MOTOR_EXTRAS).length).toBeGreaterThan(0);
  });
});

describe("the panel's results", () => {
  it("rates every motor insurer, deterministically", () => {
    const a = motorResults(motor, YEAR, {});
    const b = motorResults(motor, YEAR, {});
    expect(a).toEqual(b);
    expect(a.length).toBe(panel().motor.length);
    for (const r of a) {
      if (r.eligible) {
        expect(r.vat).toBe(vatOf(r.subtotal));
        expect(r.total).toBe(r.subtotal + r.vat);
      }
    }
  });

  it("an older vehicle is refused by an insurer with a reason", () => {
    const old = motorResults({ ...motor, year: 2014 }, YEAR, {});
    const no = old.filter((r) => !r.eligible);
    expect(no.length).toBeGreaterThan(0);
    expect(no[0]!.eligible ? "" : no[0]!.reasons[0]).toContain("years old");
  });

  it("an optional add-on raises the price by its listed price", () => {
    const base = motorResults(motor, YEAR, {});
    const first = base.find((r) => r.eligible && r.addOns.some((a) =>
      a.status === "optional"))!;
    if (!first.eligible) throw new Error("unreachable");
    const code = first.addOns.find((a) => a.status === "optional")!;
    const withIt = motorResults(motor, YEAR,
      { [first.insurerId]: [code.code] })
      .find((r) => r.insurerId === first.insurerId)!;
    if (!withIt.eligible) throw new Error("unreachable");
    expect(withIt.subtotal - first.subtotal).toBe(code.listPrice);
  });

  it("third party is a flat price and ignores the value", () => {
    const tp = (v: bigint) => motorResults({ ...motor, cover: "third_party",
      valueFils: fils(v) }, YEAR, {}).map((r) =>
      r.eligible ? r.premium : null);
    expect(tp(5_000_000n)).toEqual(tp(9_000_000n));
  });

  it("medical: individual plans only, family priced by band", () => {
    const r = medicalResults(family);
    expect(r.length).toBe(book.rating.medical.length);
    const ok = r.find((x) => x.eligible)!;
    if (!ok.eligible) throw new Error("unreachable");
    expect(ok.members.length).toBe(3);
    expect(ok.vat).toBe(vatOf(ok.premium));
  });

  it("medical: a company census gets the group discount", () => {
    const risk: MedicalRisk = { ...family, kind: "group",
      members: Array.from({ length: 22 }, () => ({
        ageBand: "26-35" as const, relation: "employee" as const })) };
    const ok = medicalResults(risk).find((x) => x.eligible)!;
    if (!ok.eligible) throw new Error("unreachable");
    expect(ok.groupDiscount > 0n).toBe(true);
  });
});

describe("risks from the records", () => {
  it("counts whole years between two days", () => {
    expect(yearsBetween("1990-06-15", "2026-06-14")).toBe(35);
    expect(yearsBetween("1990-06-15", "2026-06-15")).toBe(36);
    expect(yearsBetween("2026-10-27", "2026-01-01")).toBe(0);
  });

  it("puts an age in the builder's band", () => {
    expect([17, 18, 25, 26, 45, 46, 64, 65].map(bandOf)).toEqual(
      ["0-17", "18-25", "18-25", "26-35", "36-45", "46-55", "56-64",
        "65+"]);
  });

  it("a vehicle record becomes a motor risk with the owner's age", () => {
    const v = book.vehicles.find((x) => book.clients.some((c) =>
      c.id === x.ownerId && c.dob !== undefined))!;
    const o = book.clients.find((c) => c.id === v.ownerId)!;
    const r = motorRiskOf(v, o, book, BROKER_TODAY);
    expect(r.valueFils).toBe(v.valueFils);
    expect(r.driverAge).toBe(yearsBetween(o.dob!, BROKER_TODAY));
  });

  it("a company's census is its current members", () => {
    const co = book.clients.find((c) => c.kind === "company" &&
      book.members.some((m) => m.companyId === c.id))!;
    const m = membersOf(book, co, BROKER_TODAY);
    expect(m.length).toBe(book.members.filter((x) =>
      x.companyId === co.id && x.leftOn === undefined).length);
    expect(medicalRiskOf(co, m).kind).toBe("group");
  });
});

describe("the data set's quotations as builder quotations", () => {
  const { quotes, oppOf } = seedQuotations(book);
  it("one for each, with its opportunity", () => {
    expect(quotes.length).toBe(book.quotes.length);
    for (const q of quotes) expect(oppOf[q.id]).toBeDefined();
  });
  it("keeps status, version and the recommended option", () => {
    for (const [i, q] of quotes.entries()) {
      const src = book.quotes[i]!;
      expect(q.status).toBe(src.status);
      expect(q.version).toBe(src.version);
      expect(q.options.length).toBe(src.options.length);
      expect(q.recommendedId).not.toBeNull();
    }
  });
  it("an accepted one carries its acceptance", () => {
    const a = quotes.filter((q) => q.status === "accepted");
    for (const q of a) expect(q.acceptance).not.toBeNull();
  });
  it("totals add up for every one", () => {
    for (const q of quotes) {
      for (const t of totals(q)) {
        expect(t.total).toBe(t.subtotal + t.vat);
      }
    }
  });
});

const start = (): BrokerQuotesSlice => ({ brokerQuotes: BQ_INITIAL });
const draft = (s: BqState) => {
  let q = create({ id: nextId(s), clientRef: "x", risk: motor,
    createdOn: BROKER_TODAY });
  const o = optionFor(q.id, motor, "ins-najma", YEAR)!;
  q = addOption(q, o);
  return q;
};

describe("the store", () => {
  it("a created quotation is listed first and ids count up", () => {
    let s = start();
    const q = draft(s.brokerQuotes);
    s = reduceBq(s, { type: "bq-put", step: "create", q, by: "e", on: "d",
      meta: { oppId: null, renewOf: null, by: "e" } });
    expect(s.brokerQuotes.next).toBe(2);
    expect(nextId(s.brokerQuotes)).toBe("bq-0002");
    expect(allQuotes(s.brokerQuotes)[0]!.q.id).toBe(q.id);
    expect(allQuotes(s.brokerQuotes).length).toBe(book.quotes.length + 1);
  });

  it("undo of a create removes it; undo of a change restores it", () => {
    let s = start();
    const q = draft(s.brokerQuotes);
    s = reduceBq(s, { type: "bq-put", step: "create", q, by: "e", on: "d" });
    const issued = issue(q, { on: BROKER_TODAY, validUntil: "2026-11-26" });
    s = reduceBq(s, { type: "bq-put", step: "issue", q: issued, by: "e",
      on: "d" });
    expect(quoteOf(s.brokerQuotes, q.id)!.status).toBe("issued");
    s = reduceBq(s, { type: "bq-undo", id: q.id, prev: q });
    expect(quoteOf(s.brokerQuotes, q.id)!.status).toBe("draft");
    s = reduceBq(s, { type: "bq-undo", id: q.id, prev: null });
    expect(quoteOf(s.brokerQuotes, q.id)).toBeNull();
  });

  it("an acceptance records the opportunity at binding, undo clears", () => {
    let s = start();
    const q0 = draft(s.brokerQuotes);
    const q = accept(issue(q0, { on: BROKER_TODAY,
      validUntil: "2026-11-26" }), { optionId: q0.options[0]!.id,
      at: "2026-10-28T09:00", channel: "email" });
    const bind = { oppId: "opp-1", quoteId: q.id, optionId: "o",
      insurerId: "ins-najma", at: "2026-10-28T09:00", channel: "email" };
    s = reduceBq(s, { type: "bq-put", step: "accept", q, by: "e", on: "d",
      bind });
    expect(s.brokerQuotes.binding["opp-1"]).toEqual(bind);
    s = reduceBq(s, { type: "bq-undo", id: q.id, prev: q0,
      unbindOpp: "opp-1" });
    expect(s.brokerQuotes.binding["opp-1"]).toBeUndefined();
  });

  it("a version keeps the first exactly; headline is the recommended", () => {
    const q = issue(draft(BQ_INITIAL), { on: BROKER_TODAY,
      validUntil: "2026-11-26" });
    const v2 = revise(q);
    expect(v2.version).toBe(2);
    expect(v2.history[0]!.options).toEqual(q.options);
    expect(headline(q)!.optionId).toBe(q.recommendedId);
  });

  it("templates add and delete", () => {
    let s = start();
    const t = { ...BUILT_IN_TEMPLATES[0]!, id: "tpl-1", builtIn: false };
    s = reduceBq(s, { type: "bq-template-add", t, by: "e", on: "d" });
    expect(s.brokerQuotes.templates.length).toBe(1);
    s = reduceBq(s, { type: "bq-template-delete", id: "tpl-1", by: "e",
      on: "d" });
    expect(s.brokerQuotes.templates).toEqual([]);
  });

  it("a day past valid-until is flagged", () => {
    const q = issue(draft(BQ_INITIAL), { on: BROKER_TODAY,
      validUntil: "2026-10-30" });
    expect(pastDay(q, "2026-10-31")).toBe(true);
    expect(pastDay(q, "2026-10-30")).toBe(false);
  });
});

describe("templates, explanation and the document", () => {
  it("both built-in templates quote at least two insurers", () => {
    for (const t of BUILT_IN_TEMPLATES) {
      const ok = t.picks.filter((p) => optionFor("q", t.risk, p, YEAR));
      expect(ok.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("the explanation adds up to the total, step by step", () => {
    const q = draft(BQ_INITIAL);
    const t = totals(q)[0]!;
    const ex = explainOption(q, q.options[0]!, t);
    const sums = ex.steps.filter((s) => s.op !== undefined);
    expect(sums.at(-1)!.op).toBe("total");
    expect(ex.result.value).toEqual({ kind: "money", fils: t.total });
  });

  it("the document has the options, the price lines and the total", () => {
    const q = issue(draft(BQ_INITIAL), { on: BROKER_TODAY,
      validUntil: "2026-11-26" });
    const d = quotationDoc(q, BROKER_TODAY);
    expect(d.title).toContain(q.id);
    expect(d.sections.map((s) => s.heading)).toContain("The price");
    const price = d.sections.find((s) => s.heading === "The price")!;
    expect(price.table!.total![1]).toEqual({ fils: totals(q)[0]!.total });
  });
});

import { waitingFor } from "../../src/broker-quotes/model";
describe("waiting for", () => {
  it("lists open quotations for the producer, past ones flagged", () => {
    const w = waitingFor(BQ_INITIAL, BROKER_TODAY);
    expect(w.every((x) => x.seat === "employee")).toBe(true);
    const late = waitingFor(BQ_INITIAL, "2027-12-31");
    expect(late.some((x) => x.text.includes("past its day"))).toBe(true);
  });
});
