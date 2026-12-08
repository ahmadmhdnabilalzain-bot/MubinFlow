import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { fils } from "@payroll/engine";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { unassignedLeads } from "../../src/broker-book/queue";
import { brokerBook } from "../../src/broker-client/viewer";
import { oppPortOfPipeline } from "../../src/crm/opp-port";
import { crmStart } from "../../src/crm/start";
import { world } from "../../src/crm/world";
import type { DemoState } from "../../src/demo/state";
import { setOppPort } from "../../src/kernel/opp-port";
import { issuedInvoices } from "../../src/broker-premiums/issued";
import { annualOfLocation, effectiveProblem, figuresForAdd,
  figuresForChange } from "../../src/broker-property/endorse";
import { PROPERTY_INSURERS } from "../../src/broker-property/panel";
import { daysToEnd, renewalWindow, stepOf, yearEnd }
  from "../../src/broker-property/policy";
import * as pq from "../../src/broker-property/quote";
import { overallRate, premiumOf, ratePanel, ratePropertyRisk,
  totalInsured } from "../../src/broker-property/rating";
import { seededPolicies } from "../../src/broker-property/seed";
import { PROPERTY_INITIAL, allPolicies, reduceBrokerProperty,
  type RequestIn } from "../../src/broker-property/state";
import { surveyFor } from "../../src/broker-property/survey";
import type { Location, PropertyRisk } from "../../src/broker-property/types";
import { setTenantConfig } from "../../src/tenant/tenant";

const TODAY = "2026-10-27";
const aed = (n: number) => fils(BigInt(n) * 100n);

beforeEach(() => {
  setOppPort(oppPortOfPipeline);
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
});
afterEach(() => {
  setTenantConfig(null);
  setOppPort(null);
});

const loc = (over: Partial<Location> = {}): Location => ({
  id: "loc-t1", label: "Warehouse T", emirate: "Dubai", area: "Test",
  building: "warehouse", construction: "concrete",
  protection: { sprinklers: true, alarms: true, civilDefence: "valid" },
  sums: { building: aed(0), contents: aed(0), fitOut: aed(0),
    stock: aed(5_000_000), machinery: aed(0) }, ...over });

const risk = (over: Partial<PropertyRisk> = {}): PropertyRisk => ({
  line: "factory", activity: "warehouse", detail: "Dry goods",
  locations: [loc()], covers: ["par"],
  limits: { grossProfit: aed(0), indemnityMonths: 12, money: aed(0),
    fidelity: aed(0), liability: aed(0), transit: aed(0) },
  claims3y: 0, claimsFils: aed(0), ...over });

const najma = PROPERTY_INSURERS[0]!;

describe("rating by per mille of the sum insured", () => {
  it("rates a protected concrete Dubai warehouse at 1.07 per mille", () => {
    const o = ratePropertyRisk(risk(), najma);
    if (!o.eligible) throw new Error("eligible");
    // 15500 x 0.90 x 0.85 x 0.95 x 0.95 = 10702 rate points.
    expect(o.lines[0]!.rate).toBe(10702);
    expect(o.lines[0]!.premiumFils).toBe(aed(5_351));
    expect(o.netFils).toBe(aed(5_351));
    expect(premiumOf(aed(1_000_000), 8500)).toBe(aed(850));
  });
  it("moves the rate the way an underwriter would", () => {
    const rate = (r: PropertyRisk): number => {
      const o = ratePropertyRisk(r, najma);
      return o.eligible ? o.lines[0]!.rate : -1;
    };
    const base = rate(risk());
    const bare = loc({ protection: { sprinklers: false, alarms: false,
      civilDefence: "valid" } });
    expect(rate(risk({ locations: [bare] }))).toBeGreaterThan(base);
    const expired = loc({ protection: { sprinklers: true, alarms: true,
      civilDefence: "expired" } });
    expect(rate(risk({ locations: [expired] }))).toBeGreaterThan(base);
    expect(rate(risk({ claims3y: 2 }))).toBeGreaterThan(base);
    expect(rate(risk({ activity: "heavy-factory" })))
      .toBeGreaterThan(base);
    expect(rate(risk({ locations: [loc({ construction: "steel-panel" })]
    }))).toBeGreaterThan(base);
  });
  it("keeps typical risks inside the UAE range of about 1 to 5 per " +
    "mille", () => {
    for (const p of seededPolicies()) {
      const insured = p.locations.reduce((t, l) => t + l.sums.building +
        l.sums.contents + l.sums.fitOut + l.sums.stock +
        l.sums.machinery, 0n);
      const parLine = p.lines.find((x) => x.code === "par")!;
      const permille = parLine.rate / 10000;
      expect(permille, p.policyNo).toBeGreaterThan(0.5);
      expect(permille, p.policyNo).toBeLessThan(5);
      expect(insured).toBeGreaterThan(0n);
    }
    const o = ratePropertyRisk(risk(), najma);
    if (!o.eligible) throw new Error("eligible");
    const overall = overallRate(o.netFils, totalInsured(risk()));
    expect(overall).toBeGreaterThan(9_000);
    expect(overall).toBeLessThan(50_000);
  });
  it("says why an insurer cannot write a risk", () => {
    const heavy = ratePanel(risk({ activity: "heavy-factory" }));
    const no = heavy.filter((o) => !o.eligible);
    expect(no.map((o) => o.insurerId).sort())
      .toEqual(["ins-ofuq", "ins-wahat"]);
    const mb = ratePropertyRisk(risk({ covers: ["par", "mb"] }),
      PROPERTY_INSURERS[3]!);
    expect(mb.eligible).toBe(false);
    expect(ratePropertyRisk(risk({ locations: [] }), najma).eligible)
      .toBe(false);
  });
  it("applies the warehouse deductible of AED 5,000 and a minimum " +
    "premium", () => {
    const o = ratePropertyRisk(risk(), najma);
    if (!o.eligible) throw new Error("eligible");
    expect(o.deductibles[0]!.text).toContain("5,000");
    const tiny = risk({ locations: [loc({ sums: { building: aed(0),
      contents: aed(0), fitOut: aed(0), stock: aed(100_000),
      machinery: aed(0) } })] });
    const t = ratePropertyRisk(tiny, najma);
    if (!t.eligible) throw new Error("eligible");
    expect(t.netFils).toBe(aed(1_500));
  });
});

describe("the survey flag", () => {
  it("asks for a survey above AED 10m, and says why", () => {
    const small = surveyFor(risk());
    expect(small.required).toBe(false);
    const big = surveyFor(risk({ locations: [loc({ sums: { building:
      aed(0), contents: aed(0), fitOut: aed(0), stock: aed(12_000_000),
      machinery: aed(0) } })] }));
    expect(big.required).toBe(true);
    expect(big.reasons.join(" ")).toContain("10,000,000");
  });
  it("asks when a certificate has expired, or sprinklers are missing",
    () => {
      const l = loc({ protection: { sprinklers: false, alarms: false,
        civilDefence: "expired" }, sums: { building: aed(0),
        contents: aed(0), fitOut: aed(0), stock: aed(6_000_000),
        machinery: aed(0) } });
      const s = surveyFor(risk({ locations: [l] }));
      expect(s.required).toBe(true);
      expect(s.recommendations.join(" ")).toContain("civil defence");
      expect(s.recommendations.join(" ")).toContain("sprinklers");
      expect(s.note).toContain("survey is needed");
    });
});

describe("the quotation", () => {
  const start = (): pq.PropertyQuote => pq.newQuote({ id: "pq-0001",
    clientRef: "cli-001", clientName: "Harbour Demo Logistics LLC",
    requestId: null, oppId: null, risk: risk(), createdOn: TODAY,
    by: "PR-02" });
  const filled = (): pq.PropertyQuote => {
    let q = start();
    for (const o of pq.panelOf(q).slice(0, 3)) q = pq.addOption(q, o);
    return q;
  };
  it("holds at most three options and keeps one recommended", () => {
    const q = filled();
    expect(q.options).toHaveLength(3);
    expect(q.recommendedId).toBe(q.options[0]!.id);
    const four = pq.panelOf(q).find((o) => o.insurerId === "ins-ofuq")!;
    expect(() => pq.addOption(q, four)).toThrow(/at most 3/);
    expect(() => pq.addOption(start(), pq.panelOf(start()).filter((o) =>
      !o.eligible)[0] ?? { eligible: false, insurerId: "x",
      insurerName: "X", reasons: ["no"] })).toThrow();
  });
  it("adds 5% VAT to the premium and to the fee", () => {
    let q = filled();
    q = pq.setBrokerFee(q, aed(500));
    const t = pq.totalsOf(q)[0]!;
    const net = q.options[0]!.netFils;
    expect(t.vatFils).toBe(fils((net + aed(500)) * 5n / 100n));
    expect(t.totalFils).toBe(fils(net + aed(500) + t.vatFils));
    expect(() => pq.setBrokerFee(q, fils(-1n))).toThrow();
  });
  it("issues, shares, is accepted and then cannot change", () => {
    let q = pq.issue(filled(), TODAY);
    expect(q.validUntil).toBe("2026-11-26");
    expect(() => pq.addOption(q, pq.panelOf(q)[0]!)).toThrow(/issued/);
    q = pq.share(q, TODAY);
    expect(q.status).toBe("shared");
    expect(() => pq.accept(q, q.options[0]!.id, "2026-12-01", "x"))
      .toThrow(/open until/);
    q = pq.accept(q, q.options[1]!.id, "2026-10-30", "Noura");
    expect(q.status).toBe("accepted");
    expect(q.acceptance?.optionId).toBe(q.options[1]!.id);
    expect(() => pq.share(q, TODAY)).toThrow();
    expect(() => pq.issue(start(), TODAY)).toThrow(/at least one/);
  });
});

const REQ: RequestIn = { company: "Falcon Demo Trading LLC",
  clientId: null, contact: "Hind Sabry",
  email: "hind@falcon.demo.example", phone: "+971 4 555 0100",
  emirate: "Dubai", summary: "Warehouse, Dubai Investments Park.",
  risk: risk(), on: TODAY };

const base = (): DemoState => ({ role: "employee", seatGrants: [],
  readOnly: false, clientId: null, crm: crmStart(),
  ...PROPERTY_INITIAL }) as unknown as DemoState;

describe("a public property request", () => {
  it("makes an unowned lead, an opportunity and the task", () => {
    const s = reduceBrokerProperty(base(), { type: "bkp-request",
      request: REQ, owner: "emp-017" });
    expect(s.bkProperty.requests).toHaveLength(1);
    const w = world(s.crm);
    const lead = w.leads.find((l) => l.id === "b-lead-pq-001")!;
    expect(lead.owner).toBe("");
    expect(lead.offerType).toBe("property-factory");
    expect(unassignedLeads(w.leads).map((l) => l.id))
      .toContain("b-lead-pq-001");
    const opp = w.opps.find((o) => o.id === "b-opp-pq-001")!;
    expect(opp.name).toContain("Falcon Demo Trading LLC");
    const task = w.activities.find((a) =>
      a.subject === "Prepare the property quotation")!;
    expect(task.recordId).toBe(lead.id);
    expect(task.owner).toBe("");
    expect(s.bkProperty.requests[0]!.leadId).toBe(lead.id);
  });
  it("numbers the next request on and never repeats a lead", () => {
    let s = reduceBrokerProperty(base(), { type: "bkp-request",
      request: REQ, owner: "emp-017" });
    s = reduceBrokerProperty(s, { type: "bkp-request", request: REQ,
      owner: "emp-017" });
    expect(s.bkProperty.requests.map((r) => r.id))
      .toEqual(["preq-002", "preq-001"]);
    expect(world(s.crm).leads.filter((l) =>
      l.offerType === "property-factory")).toHaveLength(2);
  });
});

describe("bind and issue, and the premium book", () => {
  function issued(): DemoState {
    let s = reduceBrokerProperty(base(), { type: "bkp-request",
      request: { ...REQ, clientId: "cli-001" }, owner: "emp-017" });
    const req = s.bkProperty.requests[0]!;
    let q = pq.newQuote({ id: "pq-0001", clientRef: "cli-001",
      clientName: "Harbour Demo Logistics LLC", requestId: req.id,
      oppId: req.oppId, risk: risk(), createdOn: TODAY, by: "PR-02" });
    q = pq.addOption(q, pq.panelOf(q)[0]!);
    q = pq.share(pq.issue(q, TODAY), TODAY);
    s = reduceBrokerProperty(s, { type: "bkp-quote-put", q,
      step: "share", by: "PR-02", on: TODAY });
    s = reduceBrokerProperty(s, { type: "bkp-accept", quoteId: q.id,
      optionId: q.options[0]!.id, by: "Noura Al Ketbi", on: TODAY });
    s = reduceBrokerProperty(s, { type: "bkp-place", quoteId: q.id,
      by: "PR-02", on: TODAY });
    const id = s.bkProperty.placements[0]!.id;
    s = reduceBrokerProperty(s, { type: "bkp-confirm", id, by: "PR-02",
      on: TODAY });
    return reduceBrokerProperty(s, { type: "bkp-issue", id, by: "PR-02",
      on: TODAY });
  }
  it("walks placing, cover note, policy number, paid", () => {
    let s = issued();
    const pl = s.bkProperty.placements[0]!;
    expect(stepOf(pl)).toBe("issued");
    expect(pl.policyNo).toBe("PN-PRP-2026-0006");
    expect(s.bkProperty.policies).toHaveLength(1);
    expect(s.bkProperty.policies[0]!.end).toBe("2027-10-26");
    s = reduceBrokerProperty(s, { type: "bkp-paid", id: pl.id,
      by: "George", on: TODAY });
    expect(stepOf(s.bkProperty.placements[0]!)).toBe("paid");
  });
  it("is refused out of order and never twice", () => {
    const s0 = base();
    expect(reduceBrokerProperty(s0, { type: "bkp-place", quoteId: "x",
      by: "a", on: TODAY })).toBe(s0);
    const s = issued();
    const again = reduceBrokerProperty(s, { type: "bkp-place",
      quoteId: "pq-0001", by: "a", on: TODAY });
    expect(again.bkProperty.placements).toHaveLength(1);
  });
  it("makes one premium invoice, net plus 5% VAT, due in 30 days", () => {
    const s = issued();
    const ids = new Set(brokerBook().clients.map((c) => c.id));
    const inv = issuedInvoices(s.bkProperty.placements, ids, 127);
    expect(inv).toHaveLength(1);
    const i = inv[0]!.inv;
    expect(i.clientId).toBe("cli-001");
    expect(i.invoiceNo).toBe("INV-2026-00128");
    expect(i.totalFils).toBe(fils(i.netFils + i.vatFils));
    expect(i.vatFils).toBe(fils(i.netFils * 5n / 100n));
    expect(i.dueOn).toBe("2026-11-26");
  });
});

describe("endorsements, pro rata", () => {
  const harbour = seededPolicies()[0]!;
  const added = loc({ id: "loc-new", label: "Warehouse B",
    sums: { building: aed(0), contents: aed(100_000), fitOut: aed(0),
      stock: aed(2_000_000), machinery: aed(0) } });
  it("charges the extra annual premium for the days left", () => {
    const f = figuresForAdd(harbour, added, "2026-11-01");
    const annual = annualOfLocation(harbour, added);
    expect(f.annualFils).toBe(annual);
    expect(f.termDays).toBe(365);
    expect(f.daysRemaining).toBe(34);
    expect(f.proRataFils).toBe(fils((annual * 34n * 2n + 365n) /
      (2n * 365n)));
    expect(f.vatFils).toBe(fils((f.proRataFils * 5n * 2n + 100n) /
      200n));
    expect(f.totalFils).toBe(fils(f.proRataFils + f.vatFils));
  });
  it("gives an exact credit for a lower sum", () => {
    const l0 = harbour.locations[0]!;
    const up = figuresForChange(harbour, l0.id, { ...l0.sums,
      stock: aed(9_500_000) }, "2026-11-01")!;
    const down = figuresForChange({ ...harbour, locations: [up.location] },
      l0.id, l0.sums, "2026-11-01")!;
    expect(up.figures.totalFils).toBeGreaterThan(0n);
    expect(down.figures.totalFils).toBe(fils(-up.figures.totalFils));
    expect(figuresForChange(harbour, "nope", l0.sums, TODAY)).toBeNull();
  });
  it("checks the effective date", () => {
    expect(effectiveProblem(harbour, "2027-06-01", TODAY))
      .toContain("policy year");
    expect(effectiveProblem(harbour, "x", TODAY)).toContain("year-month");
    expect(effectiveProblem(harbour, "2026-11-01", TODAY)).toBeNull();
  });
  it("raises a charge in the premium book and applies the change", () => {
    let s = base();
    const f = figuresForAdd(harbour, added, "2026-11-01");
    s = reduceBrokerProperty(s, { type: "bkp-endorse", endorsement: {
      policyId: harbour.id, clientId: "cli-001", kind: "add-location",
      effectiveOn: "2026-11-01", location: added, previousSums: null,
      figures: f, requestedBy: "Rashid Karim", by: "Rashid Karim",
      role: "employee", on: TODAY } });
    const id = s.bkProperty.endorsements[0]!.id;
    const go = (to: "sent-to-insurer" | "confirmed" | "invoiced" |
      "applied") => { s = reduceBrokerProperty(s, { type:
      "bkp-endorse-advance", id, to, by: "AH-01", role: "employee",
      on: TODAY }); };
    go("confirmed");
    expect(s.bkProperty.endorsements[0]!.status).toBe("requested");
    go("sent-to-insurer"); go("confirmed"); go("invoiced");
    expect(s.bkProperty.placements).toHaveLength(1);
    const ids = new Set(brokerBook().clients.map((c) => c.id));
    const inv = issuedInvoices(s.bkProperty.placements, ids, 127);
    expect(inv[0]!.inv.totalFils).toBe(f.totalFils);
    go("applied");
    const pol = allPolicies(s.bkProperty).find((p) => p.id === harbour.id)!;
    expect(pol.locations.map((l) => l.id)).toContain("loc-new");
    expect(seededPolicies()[0]!.locations).toHaveLength(1);
  });
  it("allows taking back only before the charge is raised", () => {
    let s = reduceBrokerProperty(base(), { type: "bkp-endorse",
      endorsement: { policyId: harbour.id, clientId: "cli-001",
        kind: "add-location", effectiveOn: "2026-11-01",
        location: added, previousSums: null,
        figures: figuresForAdd(harbour, added, "2026-11-01"),
        by: "x", role: "employee", on: TODAY } });
    const id = s.bkProperty.endorsements[0]!.id;
    s = reduceBrokerProperty(s, { type: "bkp-endorse-undo", id });
    expect(s.bkProperty.endorsements[0]!.undone).toBe(true);
  });
});

describe("the seeded policies and renewal windows", () => {
  it("are five fictional policies of existing company clients", () => {
    const ps = seededPolicies();
    expect(ps).toHaveLength(5);
    const ids = new Set(brokerBook().clients.map((c) => c.id));
    for (const p of ps) {
      expect(ids.has(p.clientId), p.id).toBe(true);
      expect(p.clientName).toContain("Demo");
      expect(p.insurerName).toContain("Demo");
      expect(p.totalFils).toBe(fils(p.netFils + p.vatFils));
    }
    expect(ps[0]!.clientName).toBe("Harbour Demo Logistics LLC");
  });
  it("put the renewals at 45, 30 and 15 days", () => {
    expect(renewalWindow(38)).toBe(45);
    expect(renewalWindow(30)).toBe(30);
    expect(renewalWindow(16)).toBe(30);
    expect(renewalWindow(15)).toBe(15);
    expect(renewalWindow(46)).toBeNull();
    expect(renewalWindow(-1)).toBeNull();
    const days = seededPolicies().map((p) => daysToEnd(p, TODAY));
    expect(days).toEqual([38, 138, 116, 16, 246]);
    expect(yearEnd("2026-10-27")).toBe("2027-10-26");
  });
});

describe("the reader on property papers", () => {
  it("notes an expired civil defence certificate and a location with " +
    "no sum insured, and never blocks", async () => {
    const { readBrokerDocument } = await import(
      "../../src/broker-docread/read");
    const { SAMPLE_PAPERS, SAMPLE_SHEETS, samplePdf, sampleCsv } =
      await import("../../src/broker-docread/samples");
    const cd = SAMPLE_PAPERS.find((d) => d.id === "civil-expired")!;
    const r = await readBrokerDocument("civil_defence", { name: "c.pdf",
      mime: "application/pdf", bytes: samplePdf(cd) });
    expect(r.ok).toBe(true);
    expect(r.notes.some((n) => n.rule === "expired")).toBe(true);
    expect(r.notes[0]!.text).toContain("civil defence certificate");
    const sh = SAMPLE_SHEETS.find((d) => d.id === "assets")!;
    const t = await readBrokerDocument("asset_schedule", { name: "a.csv",
      mime: "text/csv", bytes: sampleCsv(sh) });
    expect(t.ok).toBe(true);
    expect(t.fields["locations"]).toBe("3");
    expect(t.notes.map((n) => n.text).join(" ")).toContain(
      "Warehouse 14 has no sum insured");
    expect(t.table?.rows).toHaveLength(3);
  });
});
