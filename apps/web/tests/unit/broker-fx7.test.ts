import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { DemoState } from "../../src/demo/state";
import { crmStart } from "../../src/crm/start";
import { world } from "../../src/crm/world";
import { reduceCrm } from "../../src/crm/state";
import { unassignedLeads } from "../../src/broker-book/queue";
import { QUESTIONS } from "../../src/broker-funnel/health/declaration";
import { buyActions, trackAction }
  from "../../src/broker-funnel/health/actions";
import { emptyForm, formProblem, applicantOf }
  from "../../src/broker-funnel/health/form";
import { factRows } from "../../src/broker-funnel/health/facts";
import { invoiceNosOf, withOnlineSales }
  from "../../src/broker-funnel/health/book";
import { offers } from "../../src/broker-funnel/health/plans";
import { buildSale } from "../../src/broker-funnel/health/sale";
import { ONLINE_PLANS, TODAY, baseBook }
  from "../../src/broker-funnel/health/source";
import { HEALTH_INITIAL, reduceHealth }
  from "../../src/broker-funnel/health/state";
import type { Answers, Applicant }
  from "../../src/broker-funnel/health/model";
import { firstName, prefillOf } from "../../src/broker-funnel/known";
import { quoteToken } from "../../src/broker-funnel/link";
import { invoiceBaseOf, issuedInvoices, medicalInvoiceNos }
  from "../../src/broker-premiums/issued";
import { renderMessage } from "../../src/broker-campaigns/message";
import { ownerLabel } from "../../src/broker-campaigns/people";
import { GOAL_BODY } from "../../src/broker-campaigns/words";
import { jobOf } from "../../src/broker-campaigns/staff-job";
import { setTenantConfig } from "../../src/tenant/tenant";

/** FX7: the health purchase and the campaign links, walk fixes. */
beforeEach(() => {
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
});
afterEach(() => setTenantConfig(null));

const single: Applicant = {
  people: [{ id: "p1", relation: "self", name: "Omar Demo",
    dob: "1986-03-12", gender: "male" }],
  nationality: "arab", emirate: "dubai", salary: "middle",
  contact: { name: "Omar Demo", email: "omar@example.test",
    phone: "+971 50 555 0188" } };
const noYes: Answers = Object.fromEntries(QUESTIONS.map((q) =>
  [q.id, "no"]));
const host = (): DemoState => ({ role: "gm", seatGrants: [],
  readOnly: false, clientId: null, crm: crmStart(),
  ...HEALTH_INITIAL }) as unknown as DemoState;
const run = (s: DemoState, acts: readonly unknown[]): DemoState =>
  acts.reduce<DemoState>((x, a) => (a as { type: string }).type
    .startsWith("broker-health") ? reduceCrm(x as never, a as never) as
    unknown as DemoState : reduceHealth(x, a as never), s);
const buy = (s: DemoState, answers: Answers): DemoState => run(s,
  buyActions({ applicant: single, planId: "onl-najma-essential", answers,
    method: "card", campaignId: null, on: TODAY },
  s.bfHealth.sales.length + 1)!);

describe("#9 and #10: an online lead waits for the manager", () => {
  it("has no owner, is in New leads to assign, value is net", () => {
    const done = buy(host(), noYes);
    const w = world(done.crm);
    const sale = done.bfHealth.sales[0]!;
    const lead = w.leads.find((l) => l.id === sale.leadId)!;
    expect(lead.owner).toBe("");
    expect(unassignedLeads(w.leads).map((l) => l.id)).toContain(lead.id);
    const opp = w.opps.find((o) => o.id === sale.oppId)!;
    expect(opp.owner).toBe("");
    // The opportunity carries the premium before VAT.
    expect(opp.value).toBe(sale.netFils);
    expect(opp.value).toBeLessThan(sale.totalFils);
  });
});

describe("#14: the plans", () => {
  it("differ between insurers in a benefit, not only price", () => {
    for (const tier of ["basic", "essential", "enhanced", "premier"]) {
      const same = ONLINE_PLANS.filter((p) => p.tier === tier);
      const keys = new Set(same.map((p) => JSON.stringify([
        p.consultCopayBp, p.medicineCopayBp, String(p.deductibleFils),
        String(p.dentalLimitFils), String(p.opticalLimitFils),
        String(p.wellnessFils), p.waitingPeriods.preExistingMonths])));
      expect(keys.size).toBe(same.length);
    }
  });

  it("reads a deductible of none as None and counts clinics right", () => {
    const o = offers(single, TODAY).find((x) =>
      x.plan.deductibleFils === 0n)!;
    const row = (k: string) => factRows(o).find((r) => r.key === k)!;
    expect(row("deductible").value).toBe("None");
    for (const x of offers(single, TODAY)) {
      const text = String(factRows(x).find((r) =>
        r.key === "network")!.value);
      expect(text).not.toMatch(/\b1 (hospitals|clinics|pharmacies)/);
    }
  });
});

describe("#15: no choice made for the buyer", () => {
  it("starts blank and says what to choose", () => {
    const f = emptyForm({ name: "Sara Farouk", email: "s@example.test",
      phone: "+971 50 555 0100" });
    expect(f.people[0]!.gender).toBe("");
    expect(f.nationality).toBe("");
    expect(f.salary).toBe("");
    expect(formProblem(f, TODAY)).toContain("gender");
    const g = { ...f, people: [{ ...f.people[0]!, gender: "female" as const,
      dob: "1990-01-01" }] };
    expect(formProblem(g, TODAY)).toContain("nationality");
    const h = { ...g, nationality: "arab" as const };
    expect(formProblem(h, TODAY)).toContain("salary");
    const ok = { ...h, salary: "middle" as const };
    expect(formProblem(ok, TODAY)).toBeNull();
    expect(applicantOf(ok).people[0]!.gender).toBe("female");
  });

  it("explains why a future birth date is refused", () => {
    const f = { ...emptyForm({ name: "Sara Farouk",
      email: "s@example.test", phone: "+971 50 555 0100" }),
    nationality: "arab" as const, salary: "middle" as const };
    const why = formProblem({ ...f, people: [{ ...f.people[0]!,
      gender: "female", dob: "2027-02-01" }] }, TODAY)!;
    expect(why).toContain("after today");
  });
});

describe("#4: a campaign link opens the person", () => {
  it("resolves a health recipient and counts the steps", () => {
    const link = { leadId: "cl-1", campaignId: "cmp-9",
      line: "health" as const };
    const token = quoteToken(link);
    const pre = prefillOf(token, [], [{ ...link, name: "Sara Farouk",
      email: "sara@example.test", phone: "+971 50 555 0110" }]);
    expect(pre).not.toBeNull();
    expect(pre!.about).toEqual({ name: "Sara Farouk",
      email: "sara@example.test", mobile: "+971 50 555 0110" });
    expect(pre!.line).toBe("health");
    expect(firstName(pre!.about.name)).toBe("Sara");
    const e = trackAction(pre, "bought", TODAY, 863704)!;
    expect(e).toMatchObject({ type: "broker-campaign-event", event: {
      campaignId: "cmp-9", leadId: "cl-1", line: "health",
      step: "bought", premiumFils: 863704 } });
    expect(trackAction(null, "opened", TODAY)).toBeNull();
  });
});

describe("#11: one invoice number in the book's style", () => {
  it("numbers medical invoices on from the data set's last", () => {
    const base = invoiceBaseOf(baseBook());
    expect(base).toBeGreaterThan(100);
    const done = buy(host(), noYes);
    const nos = medicalInvoiceNos(done.crm.placements, base);
    const sale = done.bfHealth.sales[0]!;
    const no = nos.get(sale.placementId!)!;
    expect(no).toBe(`INV-2026-${String(base + 1).padStart(5, "0")}`);
    expect(issuedInvoices(done.crm.placements, new Set(), base)[0]!.inv
      .invoiceNo).toBe(no);
    // The app's overlay shows that number and the done page's receipt.
    const book = withOnlineSales(baseBook(), done.bfHealth.sales, {
      [sale.id]: "NJM-2026-00001H" }, { money: true,
      invoiceNos: invoiceNosOf(done.bfHealth.sales, done.crm.placements,
        base) });
    const inv = book.invoices.find((i) => i.invoiceNo === no)!;
    const pay = book.payments.find((p) => p.invoiceId === inv.id)!;
    expect(pay.id).toBe(sale.receiptNo);
  });
});

describe("#13: member lines add up", () => {
  it("the members' premiums sum to the premium before VAT", () => {
    const got = buildSale({ applicant: { ...single, people: [
      ...single.people, { id: "p2", relation: "spouse", name: "Huda Demo",
        dob: "1990-07-02", gender: "female" }] },
    planId: "onl-najma-enhanced", answers: noYes, method: "card",
    campaignId: null, on: TODAY }, 1)!;
    const sum = got.sale.members.reduce((n, m) => n + m.premiumFils, 0);
    expect(sum).toBe(got.sale.netFils);
    expect(got.sale.netFils + got.sale.vatFils).toBe(got.sale.totalFils);
  });
});

describe("#17: campaign words", () => {
  it("capitalises after a full stop and names people", () => {
    const p = { firstName: "Sara", owner: "emp-017" } as never;
    const out = renderMessage("Hello {first name}, see {link}. {handler} " +
      "can help.", p, "Personal quote link");
    expect(out).toBe("Hello Sara, see Personal quote link. Your account " +
      "handler can help.");
    for (const body of Object.values(GOAL_BODY)) {
      expect(body).not.toMatch(/would you like your/);
    }
    expect(ownerLabel("emp-019", "Aisha Al Muhairi", jobOf("emp-019")))
      .toBe("Aisha Al Muhairi (Account handler)");
    expect(ownerLabel("emp-016", "Yousef Demo", jobOf("emp-016")))
      .toContain("Sales team manager");
  });
});
