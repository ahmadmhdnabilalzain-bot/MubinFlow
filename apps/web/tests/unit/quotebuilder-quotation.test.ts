import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import {
  MAX_OPTIONS, QuoteBuilderError, accept, addOption, create, decline,
  expire, issue, medicalOption, motorOption, rateMedical, rateMotor,
  removeOption, revise, setBrokerFee, setNotes, setRecommended, share,
  totals, validityFrom,
  type MedicalRisk, type MotorRisk, type Quotation, type QuoteBuilderErrorCode,
} from "../../src/quotebuilder";
import { MOTOR_TABLES, aedF, planOf } from "../fixtures/quotebuilder-tables";

const mrisk: MotorRisk = { line: "motor", vehicleClass: "sedan",
  valueFils: aedF(80_000), year: 2023, use: "private", driverAge: 35,
  yearsNoClaim: 3, cover: "comprehensive", emirate: "dubai" };
const opt = (i: number, addOns: ("roadside_help")[] = []) => motorOption(
  `o${i}`, rateMotor(mrisk, MOTOR_TABLES[i]!, { asOfYear: 2026, addOns }));
const draft = (): Quotation => create({ id: "Q-1", clientRef: "client-7",
  risk: mrisk, createdOn: "2026-12-07" });
const code = (f: () => unknown): QuoteBuilderErrorCode | undefined => {
  try { f(); } catch (e) { return (e as QuoteBuilderError).code; }
  return undefined;
};
const ready = (): Quotation => issue(addOption(addOption(draft(), opt(0)),
  opt(1)), { on: "2026-12-07", validUntil: "2026-12-21" });

describe("create and options", () => {
  it("starts as an empty v1 draft with no fee", () => {
    const q = draft();
    expect([q.status, q.version, q.options.length, q.brokerFee,
      q.recommendedId, q.validUntil, q.history.length])
      .toEqual(["draft", 1, 0, 0n, null, null, 0]);
  });
  it("needs an id, a client and a real date", () => {
    expect(code(() => create({ id: "", clientRef: "c", risk: mrisk,
      createdOn: "2026-12-07" }))).toBe("BAD_RISK");
    expect(code(() => create({ id: "q", clientRef: " ", risk: mrisk,
      createdOn: "2026-12-07" }))).toBe("BAD_RISK");
    expect(code(() => create({ id: "q", clientRef: "c", risk: mrisk,
      createdOn: "2026-02-30" }))).toBe("BAD_DATE");
  });
  it("the first option is recommended; the rest are not", () => {
    const q = addOption(addOption(draft(), opt(0)), opt(1));
    expect(q.recommendedId).toBe("o0");
    expect(q.options.map((o) => o.id)).toEqual(["o0", "o1"]);
  });
  it("allows at most three options", () => {
    expect(MAX_OPTIONS).toBe(3);
    const q3 = [0, 1, 2].reduce((q, i) => addOption(q, opt(i)), draft());
    expect(code(() => addOption(q3, opt(3)))).toBe("TOO_MANY_OPTIONS");
  });
  it("refuses a duplicate option id and a wrong-line option", () => {
    const q = addOption(draft(), opt(0));
    expect(code(() => addOption(q, opt(0)))).toBe("DUPLICATE_OPTION");
    const med = medicalOption("m1", rateMedical({ line: "medical",
      emirate: "dubai", kind: "individual",
      members: [{ ageBand: "26-35", relation: "self" }] },
    planOf("najma", "individual")));
    expect(code(() => addOption(q, med))).toBe("WRONG_LINE");
  });
  it("money never negative on an option", () => {
    const bad = { ...opt(0), premium: fils(-1n) };
    expect(code(() => addOption(draft(), bad))).toBe("BAD_AMOUNT");
    const bad2 = { ...opt(0), excess: fils(-1n) };
    expect(code(() => addOption(draft(), bad2))).toBe("BAD_AMOUNT");
    const bad3 = { ...opt(0), addOns: [{ code: "off_road" as const,
      included: false, price: fils(-5n) }] };
    expect(code(() => addOption(draft(), bad3))).toBe("BAD_AMOUNT");
  });
  it("removing a non-recommended option keeps the recommendation", () => {
    const q = [0, 1, 2].reduce((a, i) => addOption(a, opt(i)), draft());
    const r = removeOption(q, "o2");
    expect([r.options.length, r.recommendedId]).toEqual([2, "o0"]);
  });
  it("removing the recommended one clears it; a lone rest takes over", () => {
    const three = [0, 1, 2].reduce((a, i) => addOption(a, opt(i)), draft());
    expect(removeOption(three, "o0").recommendedId).toBeNull();
    const two = addOption(addOption(draft(), opt(0)), opt(1));
    expect(removeOption(two, "o0").recommendedId).toBe("o1");
    expect(removeOption(addOption(draft(), opt(0)), "o0").recommendedId)
      .toBeNull();
    expect(code(() => removeOption(two, "zz"))).toBe("NO_SUCH_OPTION");
  });
  it("exactly one recommended among the options", () => {
    const q = setRecommended(addOption(addOption(draft(), opt(0)), opt(1)),
      "o1");
    expect(q.recommendedId).toBe("o1");
    expect(code(() => setRecommended(q, "zz"))).toBe("NO_SUCH_OPTION");
  });
  it("is pure: the original is untouched", () => {
    const q = draft();
    addOption(q, opt(0));
    setBrokerFee(q, aedF(100));
    expect([q.options.length, q.brokerFee]).toEqual([0, 0n]);
  });
});

describe("broker fee and totals", () => {
  it("sets a fee; zero is allowed; negative is not", () => {
    const q = draft();
    expect(setBrokerFee(q, aedF(250)).brokerFee).toBe(aedF(250));
    expect(setBrokerFee(q, fils(0n)).brokerFee).toBe(0n);
    expect(code(() => setBrokerFee(q, fils(-1n)))).toBe("BAD_AMOUNT");
  });
  it("subtotal, VAT on premium and on the fee, total", () => {
    const q = setBrokerFee(addOption(draft(), opt(0, ["roadside_help"])),
      aedF(250));
    const [t] = totals(q);
    // premium 2,160.00 + add-on 120.00 = 2,280.00; fee 250.00
    expect(t!.premium).toBe(216_000n);
    expect(t!.addOns).toBe(aedF(120));
    expect(t!.subtotal).toBe(228_000n + 25_000n);
    expect(t!.premiumVat).toBe(11_400n);
    expect(t!.feeVat).toBe(1_250n);
    expect(t!.vat).toBe(12_650n);
    expect(t!.total).toBe(253_000n + 12_650n);
  });
  it("rounds the fee VAT half up", () => {
    const q = setBrokerFee(addOption(draft(), opt(0)), fils(10n));
    expect(totals(q)[0]!.feeVat).toBe(1n); // 0.5 -> 1
  });
  it("no fee: totals are the insurer's own", () => {
    const [t] = totals(addOption(draft(), opt(0)));
    expect([t!.brokerFee, t!.feeVat, t!.total]).toEqual(
      [0n, 0n, 226_800n]);
  });
  it("one row per option", () => {
    const q = addOption(addOption(draft(), opt(0)), opt(1));
    expect(totals(q).map((t) => t.optionId)).toEqual(["o0", "o1"]);
  });
});

describe("issue", () => {
  it("needs an option and a recommended one", () => {
    expect(code(() => issue(draft(), { on: "2026-12-07",
      validUntil: "2026-12-21" }))).toBe("NOTHING_TO_ISSUE");
    const q = removeOption(addOption(addOption(draft(), opt(0)), opt(1)),
      "o0");
    expect(q.recommendedId).toBe("o1");
    const none = { ...addOption(draft(), opt(0)), recommendedId: null };
    expect(code(() => issue(none, { on: "2026-12-07",
      validUntil: "2026-12-21" }))).toBe("NO_RECOMMENDED");
  });
  it("sets the status, issue date and validity", () => {
    const q = ready();
    expect([q.status, q.issuedOn, q.validUntil])
      .toEqual(["issued", "2026-12-07", "2026-12-21"]);
  });
  it("validity cannot be before the issue date or not a date", () => {
    const q = addOption(draft(), opt(0));
    expect(code(() => issue(q, { on: "2026-12-07",
      validUntil: "2026-12-06" }))).toBe("BAD_DATE");
    expect(code(() => issue(q, { on: "2026-12-07",
      validUntil: "soon" }))).toBe("BAD_DATE");
    expect(issue(q, { on: "2026-12-07", validUntil: "2026-12-07" }).status)
      .toBe("issued");
  });
  it("only a draft can be issued", () => {
    expect(code(() => issue(ready(), { on: "2026-12-08",
      validUntil: "2026-12-21" }))).toBe("NOT_DRAFT");
  });
  it("validityFrom adds days to a day", () => {
    expect(validityFrom("2026-12-07", 14)).toBe("2026-12-21");
    expect(validityFrom("2026-12-20T10:00:00Z", 14)).toBe("2027-01-03");
    expect(code(() => validityFrom("nope", 1))).toBe("BAD_DATE");
  });
  it("an issued quotation cannot be edited", () => {
    const q = ready();
    expect(code(() => addOption(q, opt(2)))).toBe("NOT_EDITABLE");
    expect(code(() => removeOption(q, "o0"))).toBe("NOT_EDITABLE");
    expect(code(() => setRecommended(q, "o1"))).toBe("NOT_EDITABLE");
    expect(code(() => setBrokerFee(q, aedF(1)))).toBe("NOT_EDITABLE");
    expect(code(() => setNotes(q, "a", "b"))).toBe("NOT_EDITABLE");
  });
  it("notes and terms can be set on a draft", () => {
    const q = setNotes(draft(), "Agency repair kept", "Valid 14 days");
    expect([q.notes, q.terms]).toEqual(["Agency repair kept",
      "Valid 14 days"]);
  });
});

describe("share, revise and history", () => {
  it("share records the send and moves to shared", () => {
    const q = share(ready(), { on: "2026-12-08", channel: "whatsapp" });
    expect([q.status, q.shares]).toEqual(["shared",
      [{ on: "2026-12-08", channel: "whatsapp" }]]);
    const again = share(q, { on: "2026-12-09", channel: "email" });
    expect(again.shares).toHaveLength(2);
    expect(code(() => share(draft(), { on: "2026-12-08",
      channel: "email" }))).toBe("NOT_OPEN");
  });
  it("revising makes v2 as a draft and keeps v1 exactly", () => {
    const v1 = share(ready(), { on: "2026-12-08", channel: "email" });
    const v2 = revise(v1);
    expect([v2.version, v2.status, v2.issuedOn, v2.validUntil,
      v2.shares.length, v2.acceptance]).toEqual([2, "draft", null, null, 0,
      null]);
    expect(v2.history).toHaveLength(1);
    const { history: _h, ...before } = v1;
    expect(v2.history[0]).toEqual(before);
    expect(v2.history[0]!.version).toBe(1);
    expect(v2.history[0]!.status).toBe("shared");
    expect(v2.options).toEqual(v1.options);
  });
  it("v2 can be edited and reissued; then v3 keeps both", () => {
    const v2 = setBrokerFee(revise(ready()), aedF(300));
    const v2i = issue(v2, { on: "2026-12-10", validUntil: "2026-12-24" });
    expect(v2i.brokerFee).toBe(aedF(300));
    expect(v2i.history[0]!.brokerFee).toBe(0n);
    const v3 = revise(v2i);
    expect(v3.version).toBe(3);
    expect(v3.history.map((h) => h.version)).toEqual([1, 2]);
  });
  it("an expired quotation can be revised", () => {
    const e = expire(ready(), "2027-01-01");
    expect(revise(e).history[0]!.status).toBe("expired");
  });
  it("draft, accepted and declined cannot be revised", () => {
    const acc = accept(ready(), { optionId: "o0", at: "2026-12-08",
      channel: "email" });
    const dec = decline(ready(), { at: "2026-12-08", reason: "dearer" });
    for (const q of [draft(), acc, dec]) {
      expect(code(() => revise(q))).toBe("CANNOT_REVISE");
    }
  });
});

describe("accept, decline, expire", () => {
  it("records the option, the time and the channel", () => {
    const q = accept(ready(), { optionId: "o1",
      at: "2026-12-09T10:30:00Z", channel: "whatsapp" });
    expect(q.status).toBe("accepted");
    expect(q.acceptance).toEqual({ optionId: "o1",
      at: "2026-12-09T10:30:00Z", channel: "whatsapp" });
  });
  it("works from shared and on the last valid day", () => {
    const s = share(ready(), { on: "2026-12-08", channel: "email" });
    expect(accept(s, { optionId: "o0", at: "2026-12-21T23:59:00Z",
      channel: "portal" }).status).toBe("accepted");
  });
  it("cannot accept a draft", () => {
    expect(code(() => accept(draft(), { optionId: "o0",
      at: "2026-12-08", channel: "email" }))).toBe("NOT_OPEN");
  });
  it("cannot accept an expired quotation (status or date)", () => {
    const e = expire(ready(), "2026-12-22");
    expect(code(() => accept(e, { optionId: "o0", at: "2026-12-22",
      channel: "email" }))).toBe("QUOTE_EXPIRED");
    expect(code(() => accept(ready(), { optionId: "o0", at: "2026-12-22",
      channel: "email" }))).toBe("QUOTE_EXPIRED");
  });
  it("cannot accept twice, or an unknown option, or a bad time", () => {
    const a = accept(ready(), { optionId: "o0", at: "2026-12-08",
      channel: "email" });
    expect(code(() => accept(a, { optionId: "o0", at: "2026-12-09",
      channel: "email" }))).toBe("NOT_OPEN");
    expect(code(() => accept(ready(), { optionId: "zz", at: "2026-12-08",
      channel: "email" }))).toBe("NO_SUCH_OPTION");
    expect(code(() => accept(ready(), { optionId: "o0", at: "tomorrow",
      channel: "email" }))).toBe("BAD_DATE");
  });
  it("decline records the reason; only an open quotation", () => {
    const d = decline(ready(), { at: "2026-12-08", reason: "dearer" });
    expect([d.status, d.declined])
      .toEqual(["declined", { at: "2026-12-08", reason: "dearer" }]);
    expect(code(() => decline(draft(), { at: "2026-12-08", reason: "x" })))
      .toBe("NOT_OPEN");
  });
  it("expire only after the valid-until day", () => {
    expect(code(() => expire(ready(), "2026-12-21")))
      .toBe("NOT_YET_EXPIRED");
    expect(expire(ready(), "2026-12-22").status).toBe("expired");
    expect(expire(share(ready(), { on: "2026-12-08", channel: "email" }),
      "2027-02-01").status).toBe("expired");
  });
  it("expire refuses a draft, an accepted one and a bad day", () => {
    expect(code(() => expire(draft(), "2027-01-01"))).toBe("NOT_OPEN");
    const a = accept(ready(), { optionId: "o0", at: "2026-12-08",
      channel: "email" });
    expect(code(() => expire(a, "2027-01-01"))).toBe("NOT_OPEN");
    expect(code(() => expire(ready(), "31/12/2026"))).toBe("BAD_DATE");
  });
  it("never reads a clock: the same input gives the same output", () => {
    expect(ready()).toEqual(ready());
  });
});

describe("a medical quotation", () => {
  const risk: MedicalRisk = { line: "medical", emirate: "dubai",
    kind: "individual", members: [{ ageBand: "36-45", relation: "self" },
      { ageBand: "0-17", relation: "child" }] };
  it("goes the whole way with two plans and a fee", () => {
    const mk = (id: string, ins: string) => medicalOption(id,
      rateMedical(risk, planOf(ins, "individual")));
    let q = create({ id: "Q-2", clientRef: "prospect-3", risk,
      createdOn: "2026-12-07" });
    q = addOption(addOption(q, mk("a", "najma")), mk("b", "wahat"));
    q = setBrokerFee(setRecommended(q, "b"), aedF(200));
    q = issue(q, { on: "2026-12-07", validUntil: "2026-12-21" });
    const [a, b] = totals(q);
    expect(a!.premium).toBe(aedF(6_500));
    expect(b!.premium).toBe(aedF(5_980)); // 92% of 6,500
    expect(b!.total).toBe(aedF(5_980 + 200) + aedF(299) + aedF(10));
    q = accept(q, { optionId: "b", at: "2026-12-08", channel: "in_person" });
    expect(q.acceptance!.optionId).toBe("b");
    expect(q.recommendedId).toBe("b");
  });
});
