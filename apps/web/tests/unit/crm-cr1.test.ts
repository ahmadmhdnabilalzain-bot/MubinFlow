import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CRM_BROKER_TEMPLATES, CRM_TEMPLATES } from "../../src/api/contract";
import type { CrmAction } from "../../src/crm/actions";
import { brokerSeedOf, refreshed } from "../../src/crm/broker-seed";
import { CRM_INITIAL } from "../../src/crm/model";
import { moveCheck, reduceCrm, type CrmHost } from "../../src/crm/state";
import { crmStart } from "../../src/crm/start";
import { allTemplates } from "../../src/crm/templates";
import { world } from "../../src/crm/world";
import { oppLinkOf } from "../../src/broker-quotes/opp-link";
import { brokerBook } from "../../src/broker-quotes/source";
import { setTenantConfig } from "../../src/tenant/tenant";
import { oppPortOfPipeline } from "../../src/crm/opp-port";
import { setOppPort } from "../../src/kernel/opp-port";
import { GM } from "../helpers/crm-walk";

/** CR1: the broker's desk fixes from the end-to-end walk (AW8). */
const base = { by: "emp-001", on: "2026-10-27" } as const;
const start = (): CrmHost => ({ ...GM, crm: crmStart() });
const go = (s: CrmHost, a: CrmAction): CrmHost => reduceCrm(s, a);

beforeEach(() => {
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
  setOppPort(oppPortOfPipeline);
});
afterEach(() => { setTenantConfig(null); setOppPort(null); });

describe("templates by sector (AW8 #8)", () => {
  it("the broker lists its own pipeline only, never the bank's", () => {
    const ids = allTemplates(start().crm).map((t) => t.id);
    expect(ids).toEqual(CRM_BROKER_TEMPLATES.map((t) => t.id));
    for (const t of CRM_TEMPLATES) expect(ids).not.toContain(t.id);
    expect(allTemplates(start().crm).map((t) => t.name.en).join(" "))
      .not.toMatch(/bank/i);
  });

  it("the bank keeps its four templates", () => {
    const ids = allTemplates(CRM_INITIAL).map((t) => t.id);
    expect(ids).toEqual(CRM_TEMPLATES.map((t) => t.id));
    expect(ids).not.toContain("broker-insurance");
  });
});

describe("panel quotation linked to an opportunity (AW8 #9)", () => {
  const early = (s: CrmHost) => world(s.crm).opps
    .find((o) => o.stage === "insurer-submission")!;

  it("quote comparison needs a linked quotation, then allows it", () => {
    const s0 = start();
    const opp = early(s0);
    const before = moveCheck(s0.crm, opp.id, "quote-comparison");
    expect(before.ok).toBe(false);
    if (before.ok) throw new Error("the move should be refused");
    expect(before.missingAttachments).toContain("panel-quotation");
    const s1 = go(s0, { type: "broker-desk-link", oppId: opp.id,
      quoteId: "bq-0001", ...base });
    expect(moveCheck(s1.crm, opp.id, "quote-comparison").ok).toBe(true);
    const s2 = go(s1, { type: "crm-opp-move", id: opp.id,
      stage: "quote-comparison", lostReason: "", ...base });
    expect(world(s2.crm).opps.find((o) => o.id === opp.id)!.stage)
      .toBe("quote-comparison");
  });

  it("links once, and only a known opportunity", () => {
    const s0 = start();
    const opp = early(s0);
    const link: CrmAction = { type: "broker-desk-link", oppId: opp.id,
      quoteId: "bq-0001", ...base };
    const s1 = go(s0, link);
    expect(go(s1, link)).toBe(s1);
    expect(go(s0, { ...link, oppId: "opp-9999" } as CrmAction)).toBe(s0);
  });

  it("the quotation reads the opportunity's name and stage", () => {
    const s = go(start(), { type: "broker-desk-link", oppId:
      early(start()).id, quoteId: "bq-0001", ...base });
    const opp = early(s);
    const l = oppLinkOf(s, opp.id, brokerBook());
    expect(l).not.toBeNull();
    expect(l!.name).toBe(opp.name);
    expect(l!.stageLabel).toBe("Insurer submission");
    expect(l!.line === "motor" || l!.line === "medical").toBe(true);
    expect(oppLinkOf(s, null, brokerBook())).toBeNull();
    expect(oppLinkOf(s, "nope", brokerBook())).toBeNull();
  });

  it("an opportunity made here links to the person it is for", () => {
    let s = start();
    s = go(s, { type: "crm-lead-save", ...base, lead: { id: "",
      name: "Rana Testperson", contactName: "", email: "", phone: "",
      source: "referral", offerType: "medical-family", values: {},
      note: "" } });
    s = go(s, { type: "crm-lead-convert", id: s.crm.leads.find((x) =>
      x.state === "new")!.id,
      oppName: "Rana Testperson: family medical", value: 900_000,
      closeBy: "2026-12-01", ...base });
    const id = s.crm.leads.find((x) => x.name === "Rana Testperson")!.oppId!;
    const l = oppLinkOf(s, id, brokerBook())!;
    expect(l).toMatchObject({ line: "medical", clientId: null,
      prospect: "Rana Testperson" });
    // An acceptance made for it lands on that opportunity.
    const a = go(s, { type: "broker-desk-accept", oppId: null,
      crmOppId: id, quoteId: "bq-0002", clientName: "Rana Testperson",
      offerType: "medical-family", offerLabel: "Medical",
      insurerName: "Najma Demo Insurance", planName: "Enhanced",
      premiumFils: 800_000, feeFils: 0, validUntil: "2026-11-30",
      ...base });
    expect(world(a.crm).opps.find((o) => o.id === id)!.stage)
      .toBe("binding");
    expect(world(a.crm).opps.some((o) => o.id === "bq-opp-bq-0002"))
      .toBe(false);
  });
});

describe("lead conversion (AW8 #10)", () => {
  const lead = (name: string, contactName: string, offerType: string):
    CrmAction => ({ type: "crm-lead-save", ...base, lead: { id: "", name,
    contactName, email: "a@b.example", phone: "", source: "referral",
    offerType, values: {}, note: "" } });
  const mine = (s: CrmHost) => s.crm.leads.find((x) =>
    x.state === "new")!;
  const convert = (s: CrmHost): CrmHost => go(s, { type: "crm-lead-convert",
    id: mine(s).id, oppName: "Deal", value: 100_000,
    closeBy: "2026-12-01", ...base });
  const made = (s: CrmHost) => {
    const l = s.crm.leads.find((x) => x.state === "converted" &&
      x.oppId?.startsWith("opp-"))!;
    return { l, company: s.crm.companies.find((c) => c.id === l.companyId),
      contact: s.crm.contacts.find((c) => c.id === l.contactId)! };
  };

  it("a person becomes a contact, not a company", () => {
    const s = convert(go(start(), lead("Tariq Haddad", "",
      "medical-family")));
    const { l, company, contact } = made(s);
    expect(company).toBeUndefined();
    expect(l.companyId).toBeNull();
    expect(contact).toMatchObject({ name: "Tariq Haddad", companyId: null });
    expect(s.crm.opps.find((o) => o.id === l.oppId)).toMatchObject({
      companyId: null, contactId: contact.id });
  });

  it("a business with a named contact becomes both", () => {
    const s = convert(go(start(), lead("Dune Demo Logistics", "Mina Said",
      "motor-comprehensive")));
    const { company, contact } = made(s);
    expect(company!.name).toBe("Dune Demo Logistics");
    expect(contact).toMatchObject({ name: "Mina Said",
      companyId: company!.id });
  });

  it("group medical is always a company", () => {
    const s = convert(go(start(), lead("Sam Demo", "", "medical-group")));
    expect(made(s).company!.name).toBe("Sam Demo");
  });

  it("the bank still makes a company for every lead", () => {
    setTenantConfig(null);
    const r = resolvePack(PACKS["zarqan"] ?? PACKS["sahra"]!);
    if (r.ok) setTenantConfig(r.config as TenantConfig);
    const bank: CrmHost = { ...GM, crm: CRM_INITIAL };
    const s = convert(go(bank, { type: "crm-lead-save", ...base,
      lead: { id: "", name: "Palm Court Cafe", contactName: "",
        email: "", phone: "", source: "website", offerType: "card",
        values: {}, note: "" } }));
    expect(s.crm.companies).toHaveLength(1);
  });
});

describe("cross-sell follow-up (AW8 #13)", () => {
  const act = (over: Partial<Extract<CrmAction,
    { type: "broker-desk-follow-up" }>> = {}): CrmAction => ({
    type: "broker-desk-follow-up", clientId: "cli-007",
    clientName: "Test Client", email: "t@x.example", phone: "+971 50 000",
    handler: "AH-01", subject: "Offer medical cover to Test Client",
    due: "2026-10-30", ...base, ...over });

  it("adds one task for the handler, on the client's contact", () => {
    const s = go(start(), act());
    const t = s.crm.activities.find((x) =>
      x.subject.startsWith("Offer medical"))!;
    expect(t).toMatchObject({ owner: "emp-017", recordKind: "contact",
      recordId: "b-cont-cli-007", due: "2026-10-30", doneOn: null });
    expect(world(s.crm).contacts.some((c) => c.id === "b-cont-cli-007"))
      .toBe(true);
  });

  it("is idempotent while the task is open, and refuses bad input", () => {
    const s = go(start(), act());
    expect(go(s, act())).toBe(s);
    const s0 = start();
    expect(go(s0, act({ handler: "XX-99" }))).toBe(s0);
    expect(go(s0, act({ subject: "  " }))).toBe(s0);
  });
});

describe("seed tasks near the demo day (AW8 #22)", () => {
  it("keeps a near date and spreads a stale one around today", () => {
    expect(refreshed("2026-10-29", "2026-10-27", 0)).toBe("2026-10-29");
    const d = refreshed("2026-08-29", "2026-10-27", 3);
    expect(d >= "2026-10-23" && d <= "2026-11-01").toBe(true);
  });

  it("no seeded open task is more than a week late", () => {
    const seed = brokerSeedOf(brokerBook());
    const today = brokerBook().today;
    for (const a of seed.activities) {
      expect(a.due! >= "2026-10-20", a.id).toBe(true);
      expect(today >= "2026-10-27").toBe(true);
    }
  });
});
