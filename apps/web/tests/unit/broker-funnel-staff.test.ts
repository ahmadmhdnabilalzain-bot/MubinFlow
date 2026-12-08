import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import type { FunnelLeadAction, FunnelPaidAction }
  from "../../src/crm/actions";
import { reduceCrm, type CrmHost } from "../../src/crm/state";
import { crmStart } from "../../src/crm/start";
import { world } from "../../src/crm/world";
import { booksOfState, issuedInvoices } from "../../src/broker-premiums/issued";
import { BKPREM_INITIAL } from "../../src/broker-premiums/state";
import { matchClient } from "../../src/broker-funnel/client";
import { expectedCommission } from "../../src/broker-funnel/commission";
import { paid, policyNoOf } from "../../src/broker-funnel/complete";
import { newJourney } from "../../src/broker-funnel/useJourney";
import { withFunnel, withFunnelBase }
  from "../../src/broker-funnel/overlay";
import { cards } from "../../src/broker-funnel/price";
import { BLANK_CAR } from "../../src/broker-funnel/samples";
import { FUNNEL_INITIAL, reduceFunnel, journeysOf }
  from "../../src/broker-funnel/state";
import type { Journey } from "../../src/broker-funnel/types";
import { GM } from "../helpers/crm-walk";
import { setTenantConfig } from "../../src/tenant/tenant";

/** The staff side of one online purchase, in the same books. */
beforeEach(() => {
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
});
afterEach(() => setTenantConfig(null));

const TODAY = "2026-10-27";
const book = buildBrokerBook();
const about = { name: "Mariam Al Demo", mobile: "050 123 4567",
  email: "mariam@demo.example", emirate: "dubai" as const };
const car = { ...BLANK_CAR, make: "Toyota", model: "Corolla", year: "2021",
  plate: "DX A 7012", chassis: "SMP9C2L3R4N5T6V70",
  firstReg: "2021-03-14", testDate: "2026-03-02", dob: "1990-05-14",
  licenceIssue: "2010-06-01", yearsNoClaim: "3", value: "55000",
  files: { cardFront: true, cardBack: true, test: true } };

function bought(): { j: Journey; paidJ: Journey } {
  const j0 = { ...newJourney(FUNNEL_INITIAL.brokerFunnel, "motor", null),
    about, car };
  const card = cards(car, about, TODAY, "comprehensive", {})[0]!;
  const j = { ...j0, choice: { insurerId: card.insurerId,
    cover: "comprehensive" as const } };
  return { j, paidJ: paid(j, [], card, "card", TODAY, "fnc-0001") };
}

const start = (): CrmHost => ({ ...GM, crm: crmStart() });
const lead = (extra: Partial<FunnelLeadAction> = {}): FunnelLeadAction =>
  ({ type: "broker-funnel-lead", key: "fj-0001", name: about.name,
    phone: about.mobile, email: about.email, emirate: "dubai",
    campaignId: null, saved: null, by: "Online quote", on: TODAY,
    ...extra });
const buy = (): FunnelPaidAction => {
  const { paidJ } = bought();
  return { type: "broker-funnel-paid", key: "fj-0001",
    clientId: "fnc-0001", name: about.name, phone: about.mobile,
    email: about.email, emirate: "dubai", campaignId: null,
    insurerId: paidJ.choice!.insurerId, insurerName: paidJ.insurerName,
    planName: "Comprehensive", netFils: paidJ.netFils,
    vatFils: paidJ.vatFils, policyNo: paidJ.policyNo!,
    invoiceNo: paidJ.invoiceNo!, certificateNo: paidJ.certificateNo!,
    checkOn: TODAY, by: "Online quote", on: TODAY };
};

describe("a visitor becomes a lead", () => {
  it("with source Online quote, and no seat needed", () => {
    const s1 = reduceCrm(start(), lead());
    const l = world(s1.crm).leads.find((x) => x.id === "b-lead-fn-fj-0001")!;
    expect(l).toMatchObject({ source: "online-quote", state: "new",
      name: "Mariam Al Demo" });
  });

  it("a saved, unpaid quote puts one follow-up on the handler", () => {
    const saved = lead({ saved: { insurerName: "Ofuq Demo Insurance",
      premiumFils: 161_440, followUpOn: TODAY } });
    const s1 = reduceCrm(reduceCrm(start(), saved), saved);
    const acts = world(s1.crm).activities.filter((a) =>
      a.id === "b-act-fn-fj-0001-follow");
    expect(acts).toHaveLength(1);
    expect(acts[0]).toMatchObject({ subject:
      "Follow up the unfinished online quote", doneOn: null });
    expect(world(s1.crm).leads.find((x) => x.id === "b-lead-fn-fj-0001")!
      .state).toBe("working");
  });
});

describe("a payment makes the whole story", () => {
  // Built inside the tests: the broker's CRM starts only once the
  // tenant is set (beforeEach).
  const story = () => reduceCrm(reduceCrm(start(), lead({ saved: {
    insurerName: "x", premiumFils: 1, followUpOn: TODAY } })), buy());

  // OB2 (owner's decision, #16): a sale does not make the lead
  // "Converted" by itself; it keeps the state the team last gave it.
  it("the opportunity is won and the lead keeps its state", () => {
    const s1 = story();
    const w = world(s1.crm);
    const o = w.opps.find((x) => x.id === "b-opp-fn-fj-0001")!;
    expect(o.stage).toBe("issued");
    expect(o.values["policy-number"]).toBe("OFQ-2026-90001M");
    expect(w.leads.find((x) => x.id === "b-lead-fn-fj-0001")!.state)
      .toBe("working");
    expect(w.companies.some((c) => c.id === "b-comp-fnc-0001")).toBe(true);
  });

  it("the placement is issued and paid, so Bind and issue shows it", () => {
    const s1 = story();
    const w = world(s1.crm);
    const p = s1.crm.placements!.find((x) => x.oppId ===
      "b-opp-fn-fj-0001")!;
    expect(p).toMatchObject({ policyNo: "OFQ-2026-90001M",
      paidOn: TODAY, companyId: "b-comp-fnc-0001" });
    expect(p.totalFils).toBe(p.netFils! + p.vatFils!);
  });

  it("the premium invoice and its receipt exist in the premium book", () => {
    const s1 = story();
    const w = world(s1.crm);
    const inv = issuedInvoices(s1.crm.placements,
      new Set(book.clients.map((c) => c.id)));
    const mine = inv.find((x) => x.inv.invoiceNo ===
      "INV-2026-90001M")!;
    expect(mine.payment?.amountFils).toBe(mine.inv.totalFils);
    const books = booksOfState(withFunnelBase(book, undefined),
      { bkPrem: BKPREM_INITIAL.bkPrem, crm: { placements:
        s1.crm.placements } });
    expect(books.invoices.some((v) => v.inv.id === mine.inv.id)).toBe(true);
  });

  it("the handler checks the documents, and the follow-up is closed", () => {
    const s1 = story();
    const w = world(s1.crm);
    const docs = w.activities.find((a) =>
      a.id === "b-act-fn-fj-0001-docs")!;
    expect(docs.subject).toBe(
      "Check the documents for OFQ-2026-90001M");
    expect(docs.due).toBe(TODAY);
    expect(w.activities.find((a) => a.id === "b-act-fn-fj-0001-follow")!
      .doneOn).toBe(TODAY);
  });

  it("paying twice changes nothing", () => {
    const s1 = story();
    expect(reduceCrm(s1, buy())).toBe(s1);
  });

  it("the bank's CRM never takes the steps", () => {
    const { sector: _broker, ...plain } = crmStart();
    const bank: CrmHost = { ...GM, crm: plain };
    expect(reduceCrm(bank, lead())).toBe(bank);
  });
});

describe("the client", () => {
  it("is matched by mobile or email, else new", () => {
    const known = book.clients.find((c) => c.kind === "individual")!;
    const j = { ...about, mobile: known.phone, email: "other@x.example" };
    expect(matchClient(book, [], j, "fj-0007")).toBe(known.id);
    expect(matchClient(book, [], { ...about, email: known.email }, "fj-0007"))
      .toBe(known.id);
    expect(matchClient(book, [], about, "fj-0007")).toBe("fnc-0007");
  });

  it("the same person buying twice is one client", () => {
    const { paidJ } = bought();
    expect(matchClient(book, [paidJ], about, "fj-0002"))
      .toBe(paidJ.clientId);
  });

  it("a paid journey is in the book: client, vehicle, policy, invoice", () => {
    const { paidJ } = bought();
    const f = reduceFunnel(FUNNEL_INITIAL, { type: "funnel-put",
      journey: paidJ, by: "x", on: TODAY }).brokerFunnel;
    expect(withFunnel(book, undefined)).toBe(book);
    const b = withFunnel(book, f);
    expect(b.clients.some((c) => c.id === "fnc-0001")).toBe(true);
    const pol = b.policies.find((p) => p.clientId === "fnc-0001")!;
    expect(pol).toMatchObject({ policyNo: "OFQ-2026-90001M",
      status: "live", kind: "motor_comprehensive" });
    expect(pol.totalFils).toBe(BigInt(paidJ.totalFils));
    expect(b.vehicles.find((v) => v.ownerId === "fnc-0001")!.plate)
      .toBe("DX A 7012");
    expect(b.invoices.find((i) => i.clientId === "fnc-0001")!.status)
      .toBe("paid");
    expect(withFunnelBase(book, f).invoices).toBe(book.invoices);
  });

  it("the insurer's expected commission is its rate on the net premium", () => {
    const { paidJ } = bought();
    const rate = book.insurers.find((i) =>
      i.id === paidJ.choice!.insurerId)!.commissionBps.motor;
    expect(expectedCommission(book, paidJ)).toBe(
      (BigInt(paidJ.netFils) * rate + 5_000n) / 10_000n);
  });
});

describe("the journey's own numbers and store", () => {
  it("policy numbers read like the clients' own and never meet them", () => {
    expect(policyNoOf(1, "2026", "ins-ofuq")).toBe("OFQ-2026-90001M");
    expect(policyNoOf(12, "2026", "ins-najma")).toBe("NJM-2026-90012M");
    const mine = book.policies.map((x) => x.policyNo);
    expect(mine.every((n) => /^[A-Z]{3}-\d{4}-\d{5}[MH]$/.test(n)))
      .toBe(true);
    expect(mine.includes(policyNoOf(1, "2026", "ins-ofuq"))).toBe(false);
    const { paidJ } = bought();
    expect(paidJ.invoiceNo).toBe("INV-2026-90001M");
    expect(paidJ.status).toBe("paid");
  });

  it("a row is kept by id, in order, and can be taken back", () => {
    const { j } = bought();
    const s1 = reduceFunnel(FUNNEL_INITIAL, { type: "funnel-put",
      journey: j, by: "x", on: TODAY });
    expect(journeysOf(s1.brokerFunnel).map((x) => x.id)).toEqual(["fj-0001"]);
    expect(s1.brokerFunnel.next).toBe(2);
    expect(reduceFunnel(s1, { type: "funnel-put", journey: { ...j, id: "x" },
      by: "x", on: TODAY })).toBe(s1);
    const s2 = reduceFunnel(s1, { type: "funnel-restore", id: "fj-0001",
      prev: null });
    expect(journeysOf(s2.brokerFunnel)).toEqual([]);
  });
});
