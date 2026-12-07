import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { DemoState } from "../../src/demo/state";
import { crmStart } from "../../src/crm/start";
import { world } from "../../src/crm/world";
import { stepOf } from "../../src/crm/issue-logic";
import { issuedInvoices } from "../../src/broker-premiums/issued";
import { complete, needsReview, QUESTIONS }
  from "../../src/broker-funnel/health/declaration";
import type { Applicant, Answers }
  from "../../src/broker-funnel/health/model";
import {
  NO_FILTER, offers, plansFor, toggleCompare, visible, networkOf,
} from "../../src/broker-funnel/health/plans";
import { ageOn, bandOf, loadsMaternity, priceFor }
  from "../../src/broker-funnel/health/pricing";
import { buildSale } from "../../src/broker-funnel/health/sale";
import { ONLINE_PLANS, TODAY } from "../../src/broker-funnel/health/source";
import { HEALTH_INITIAL, reduceHealth, draftKey }
  from "../../src/broker-funnel/health/state";
import { buyActions, saveActions }
  from "../../src/broker-funnel/health/actions";
import { reduceCrm } from "../../src/crm/state";
import { setTenantConfig } from "../../src/tenant/tenant";

/** The health journey: pricing, the declaration rule, the staff side. */
beforeEach(() => {
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
});
afterEach(() => setTenantConfig(null));

const family: Applicant = {
  people: [
    { id: "p1", relation: "self", name: "Omar Demo", dob: "1986-03-12",
      gender: "male" },
    { id: "p2", relation: "spouse", name: "Huda Demo", dob: "1990-07-02",
      gender: "female" },
    { id: "p3", relation: "child", name: "Sami Demo", dob: "2016-01-20",
      gender: "male" },
  ],
  nationality: "arab", emirate: "dubai", salary: "middle",
  contact: { name: "Omar Demo", email: "omar@example.test",
    phone: "+971 50 555 0188" },
};
const single: Applicant = { ...family, people: [family.people[0]!] };
const noYes: Answers = Object.fromEntries(QUESTIONS.map((q) =>
  [q.id, "no"]));
const oneYes: Answers = { ...noYes, regular: "yes" };
const plan = (tier: string, ins = "najma") =>
  ONLINE_PLANS.find((p) => p.id === `onl-${ins}-${tier}`)!;

describe("ages and bands on the demo day", () => {
  it("counts whole years and picks the band", () => {
    expect(TODAY).toBe("2026-10-27");
    expect(ageOn("1986-10-27", TODAY)).toBe(40);
    expect(ageOn("1986-10-28", TODAY)).toBe(39);
    expect(bandOf(17)).toBe("0-17");
    expect(bandOf(18)).toBe("18-30");
    expect(bandOf(40)).toBe("31-40");
    expect(bandOf(50)).toBe("41-50");
    expect(bandOf(60)).toBe("51-60");
    expect(bandOf(61)).toBe("61+");
  });
});

describe("pricing by members", () => {
  it("adds each member by age band, then 5% VAT half up", () => {
    const p = plan("essential");
    const price = priceFor(p, family, TODAY)!;
    expect(price.members.map((m) => m.band)).toEqual(
      ["31-40", "31-40", "0-17"]);
    expect(price.net).toBe(price.members.reduce((s, m) => s + m.premium,
      0n));
    expect(price.vat).toBe((price.net * 500n + 5000n) / 10000n);
    expect(price.total).toBe(price.net + price.vat);
  });

  it("a family costs more than the main member alone", () => {
    const p = plan("essential");
    const one = priceFor(p, single, TODAY)!;
    const all = priceFor(p, family, TODAY)!;
    expect(all.net).toBeGreaterThan(one.net);
    expect(all.members).toHaveLength(3);
  });

  it("the maternity loading is for a woman of 18 to 45 on a plan " +
    "with maternity", () => {
    const rich = priceFor(plan("enhanced"), family, TODAY)!;
    const lean = priceFor(plan("essential"), family, TODAY)!;
    expect(rich.members[1]!.loading).toBeGreaterThan(0n);
    expect(rich.members[0]!.loading).toBe(0n);
    expect(lean.members[1]!.loading).toBe(0n);
    const old = { ...family.people[1]!, dob: "1970-01-01" };
    expect(loadsMaternity(old, ageOn(old.dob, TODAY))).toBe(false);
  });

  it("the emirate factor moves the price", () => {
    const p = plan("essential");
    const dub = priceFor(p, family, TODAY)!.net;
    const ad = priceFor(p, { ...family, emirate: "abu-dhabi" }, TODAY)!.net;
    const ne = priceFor(p, { ...family, emirate: "northern" }, TODAY)!.net;
    expect(ad).toBeGreaterThan(dub);
    expect(ne).toBeLessThan(dub);
  });

  it("older members cost more, in every plan", () => {
    for (const p of ONLINE_PLANS) {
      const b = p.premiumByBandFils;
      expect(b["0-17"]).toBeLessThan(b["31-40"]);
      expect(b["31-40"]).toBeLessThan(b["51-60"]);
      expect(b["51-60"]).toBeLessThan(b["61+"]);
    }
  });

  it("tiers rise in price for the same family and insurer", () => {
    const t = ["basic", "essential", "enhanced", "premier"]
      .map((x) => priceFor(plan(x), family, TODAY)!.total);
    expect(t[0]).toBeLessThan(t[1]!);
    expect(t[1]).toBeLessThan(t[2]!);
    expect(t[2]).toBeLessThan(t[3]!);
  });
});

describe("the plan list", () => {
  it("a lower salary sees basic plans, others the richer tiers", () => {
    expect(plansFor("lower").every((p) => p.tier === "basic")).toBe(true);
    expect(plansFor("middle").some((p) => p.tier === "basic")).toBe(false);
    expect(plansFor("upper").map((p) => p.tier)).toContain("premier");
    expect(new Set(plansFor("lower").map((p) => p.insurerId)).size)
      .toBeGreaterThan(3);
  });

  it("filters, sorts by price and caps the comparison at three", () => {
    const all = offers(family, TODAY);
    const up = visible(all, NO_FILTER).map((o) => o.price.total);
    expect([...up].sort((a, b) => (a < b ? -1 : 1))).toEqual(up);
    const down = visible(all, { ...NO_FILTER, sort: "price-down" })
      .map((o) => o.price.total);
    expect(down).toEqual([...up].reverse());
    const mat = visible(all, { ...NO_FILTER, maternity: true });
    expect(mat.every((o) => o.plan.maternityLimitFils !== null)).toBe(true);
    const one = visible(all, { ...NO_FILTER, insurer: "ins-najma" });
    expect(one.every((o) => o.plan.insurerId === "ins-najma")).toBe(true);
    let ids: string[] = [];
    for (const id of ["a", "b", "c", "d"]) ids = toggleCompare(ids, id);
    expect(ids).toEqual(["a", "b", "c"]);
    expect(toggleCompare(ids, "b")).toEqual(["a", "c"]);
  });

  it("counts the hospitals, clinics and pharmacies of the network", () => {
    const n = networkOf(plan("premier"));
    expect(n.hospitals).toBeGreaterThan(0);
    expect(n.pharmacies).toBeGreaterThan(0);
  });
});

describe("the declaration rule", () => {
  it("needs every answer; any yes means the insurer looks first", () => {
    expect(complete({})).toBe(false);
    expect(complete(noYes)).toBe(true);
    expect(needsReview(noYes)).toBe(false);
    expect(needsReview(oneYes)).toBe(true);
  });
});

const host = (): DemoState => ({ role: "gm", seatGrants: [],
  readOnly: false, clientId: null, crm: crmStart(),
  ...HEALTH_INITIAL }) as unknown as DemoState;
const buyOf = (answers: Answers, a: Applicant = family) => ({
  applicant: a, planId: "onl-najma-essential", answers,
  method: "card" as const, campaignId: null, on: TODAY });
/** Apply the plain actions as the demo store does: crm first. */
const run = (s: DemoState, acts: readonly unknown[]): DemoState =>
  acts.reduce<DemoState>((x, a) => (a as { type: string }).type
    .startsWith("broker-health") ? reduceCrm(x as never, a as never) as
    unknown as DemoState : reduceHealth(x, a as never), s);
const buy = (s: DemoState, answers: Answers, a: Applicant = family):
  DemoState => run(s, buyActions(buyOf(answers, a), s.bfHealth.sales
    .length + 1)!);

describe("the sale", () => {
  it("builds from the plan, never from a price on screen", () => {
    const got = buildSale(buyOf(noYes), 1)!;
    expect(got.sale.id).toBe("onl-0001");
    expect(got.sale.clientId).toBe("cli-ol-0001");
    expect(got.sale.totalFils).toBe(Number(got.price.total));
    expect(got.sale.members).toHaveLength(3);
    expect(got.sale.end).toBe("2027-10-26");
    expect(buildSale({ ...buyOf(noYes), planId: "nope" }, 1)).toBeNull();
    expect(buildSale(buyOf({}), 1)).toBeNull();
  });
});

describe("the staff side of a purchase with no yes", () => {
  it("makes lead, opportunity, issued placement, premium and task", () => {
    const s0 = host();
    const saved = run(s0, saveActions(family.contact, true, "dubai",
      "cmp-1", "Family of 3.", TODAY));
    const w1 = world(saved.crm);
    const lead = w1.leads.find((l) => l.email === family.contact.email)!;
    expect(lead.source).toBe("online-quote");
    expect(lead.state).toBe("new");
    expect(saved.bfHealth.drafts[draftKey(family.contact.email)]!.done)
      .toBe(false);
    const open = w1.activities.filter((a) => a.recordId === lead.id &&
      a.doneOn === null);
    expect(open).toHaveLength(1);
    expect(open[0]!.subject).toContain("unfinished online quote");
    // The same person saving again changes nothing.
    const again = run(saved, saveActions(family.contact, true, "dubai",
      null, "", TODAY));
    expect(world(again.crm).leads).toHaveLength(w1.leads.length);

    const done = buy(saved, noYes);
    const w2 = world(done.crm);
    expect(w2.leads.find((l) => l.id === lead.id)!.state).toBe("converted");
    expect(w2.activities.find((a) => a.id === open[0]!.id)!.doneOn)
      .toBe(TODAY);
    const sale = done.bfHealth.sales[0]!;
    const opp = w2.opps.find((o) => o.id === sale.oppId)!;
    expect(opp.stage).toBe("issued");
    expect(opp.offerType).toBe("medical-family");
    const pl = (done.crm.placements ?? []).find((p) => p.id ===
      sale.placementId)!;
    expect(stepOf(pl)).toBe("issued");
    expect(pl.paidOn).toBe(TODAY);
    expect(pl.policyNo).toMatch(/^PN-MFA-2026-/);
    expect(pl.totalFils).toBe(sale.totalFils);
    expect(pl.netFils).toBe(sale.netFils);
    expect(pl.vatFils).toBe(sale.vatFils);
    const inv = issuedInvoices(done.crm.placements, new Set());
    expect(inv).toHaveLength(1);
    expect(inv[0]!.payment).not.toBeNull();
    expect(done.bfHealth.drafts[draftKey(family.contact.email)]!.done)
      .toBe(true);
  });

  it("a yes keeps the policy with the insurer and makes a handler task",
    () => {
      const done = buy(host(), oneYes, single);
      const w = world(done.crm);
      const sale = done.bfHealth.sales[0]!;
      expect(sale.review).toBe(true);
      const pl = (done.crm.placements ?? []).find((p) => p.id ===
        sale.placementId)!;
      expect(stepOf(pl)).toBe("placing");
      expect(pl.policyNo).toBeNull();
      expect(w.opps.find((o) => o.id === sale.oppId)!.stage)
        .toBe("binding");
      const task = w.activities.find((a) => a.recordId === sale.oppId &&
        a.subject.startsWith("Send the declaration to the insurer"));
      expect(task).toBeDefined();
      expect(task!.doneOn).toBeNull();
      // New online leads wait with the sales team manager (FX7 #9).
      expect(task!.owner).toBe("emp-016");
    });

  it("a second purchase gets the next ids", () => {
    const a = buy(host(), noYes, single);
    const b = buy(a, noYes, { ...single, contact: { ...single.contact,
      email: "two@example.test" } });
    expect(b.bfHealth.sales.map((x) => x.id)).toEqual(
      ["onl-0001", "onl-0002"]);
    expect(b.bfHealth.sales[1]!.clientId).toBe("cli-ol-0002");
  });
});
