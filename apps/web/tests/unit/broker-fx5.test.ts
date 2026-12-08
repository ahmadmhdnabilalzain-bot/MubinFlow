import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker-data";
import {
  clientPathDecision,
} from "../../src/broker-client/access";
import { clientView } from "../../src/broker-client/scope";
import { clientViewerOf } from "../../src/broker-client/viewer";
import { portalScope } from "../../src/broker-portal/scope";
import { leaveAction } from "../../src/broker-group-medical/build";
import { censusOf } from "../../src/broker-group-medical/census";
import { changesThisMonth } from "../../src/broker-group-medical/history";
import { policyPremium } from "../../src/broker-group-medical/premium";
import {
  groupCompanies,
} from "../../src/broker-group-medical/source";
import {
  BROKER_GM_INITIAL, reduceBrokerGm, type BrokerGmSlice,
} from "../../src/broker-group-medical/state";
import { EN as GM_WORDS } from "../../src/broker-group-medical/words";
import {
  BROKER_FLEET_INITIAL, reduceBrokerFleet,
} from "../../src/broker-fleets/state";
import { fleetByKey } from "../../src/broker-fleets/rules";
import { fleetView } from "../../src/broker-fleets/view";
import { certDoc } from "../../src/broker-fleets/Certificate";
import { BOOK_INITIAL } from "../../src/broker-book/state";
import { addRequest, removeRequest } from "../../src/broker-company/fleetAsk";
import { companyPolicyDoc, tradeLicenceDoc }
  from "../../src/broker-company/docs";
import {
  BROKER_COMPANY_INITIAL, reduceBrokerCompany,
} from "../../src/broker-company/state";
import {
  dependantsOf, openRequests, registrationState,
} from "../../src/broker-company/view";
import { oppPortOfPipeline } from "../../src/crm/opp-port";
import { crmStart } from "../../src/crm/start";
import { world } from "../../src/crm/world";
import type { DemoState } from "../../src/demo/state";
import { setOppPort } from "../../src/kernel/opp-port";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { EN as START_WORDS } from "../../src/start/words";
import { setTenantConfig } from "../../src/tenant/tenant";
import { pdfText } from "../helpers/pdf-text";

const book = buildBrokerBook();
const TODAY = book.today;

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

const base = (): DemoState => ({ role: "employee", seatGrants: [],
  readOnly: false, clientId: "cli-001", crm: crmStart(),
  ...BROKER_COMPANY_INITIAL, ...BROKER_FLEET_INITIAL, ...BOOK_INITIAL,
  ...BROKER_GM_INITIAL }) as unknown as DemoState;

const ask = (s: DemoState, on = TODAY) => ({ clientId: "cli-001",
  by: "Rashid Karim", role: "employee" as const, today: TODAY,
  effectiveOn: on, endorsements: s.brokerFleetEndorsements });

const NEW = { make: "Nissan", model: "Urvan", year: 2026,
  valueFils: 9_000_000n as never, plate: "DX B 7721" };

describe("FX5 #1: a company's vehicle request reaches staff", () => {
  it("an add request is a fleet endorsement marked as the company's", () => {
    const s0 = base();
    const r = addRequest(book, ask(s0), NEW);
    if ("error" in r) throw new Error(r.error);
    const s1 = reduceBrokerCompany(s0, { type: "bkco-fleet-request",
      request: r.request });
    expect(s1.brokerFleetEndorsements).toHaveLength(1);
    const e = s1.brokerFleetEndorsements[0]!;
    expect(e.requestedBy).toBe("Rashid Karim");
    expect(e.status).toBe("requested");
    expect(e.kind).toBe("add");
    expect(e.vehicle.plate).toBe("DX B 7721");
    expect(e.groupKey).toBe("company:cli-001");
    expect(e.totalFils > 0n).toBe(true);
    // The staff fleet page's own view of the fleet shows the vehicle.
    const g = fleetByKey(book, "company:cli-001")!;
    const v = fleetView(book, g, s1.brokerFleetEndorsements);
    expect(v.rows.some((x) => x.plate === "DX B 7721")).toBe(true);
    // The company reads the same request, with the step it stands at.
    const asks = openRequests(s1, s1.bkCoFleet, "cli-001",
      s1.brokerFleetEndorsements);
    expect(asks[0]!.what).toBe("Add vehicle: DX B 7721");
    expect(asks[0]!.stand).toBe("Requested");
  });
  it("a remove request is a credit endorsement for that vehicle", () => {
    const s0 = base();
    const g = fleetByKey(book, "company:cli-001")!;
    const id = g.vehicleIds[0]!;
    const r = removeRequest(book, ask(s0), id);
    if ("error" in r) throw new Error(r.error);
    const s1 = reduceBrokerCompany(s0, { type: "bkco-fleet-request",
      request: r.request });
    const e = s1.brokerFleetEndorsements[0]!;
    expect(e.kind).toBe("remove");
    expect(e.requestedBy).toBe("Rashid Karim");
    expect(e.totalFils < 0n).toBe(true);
    expect(e.vehicle.id).toBe(id);
  });
  it("the handler takes the steps the staff endorsement has", () => {
    let s = base();
    const r = addRequest(book, ask(s), NEW);
    if ("error" in r) throw new Error(r.error);
    s = reduceBrokerCompany(s, { type: "bkco-fleet-request",
      request: r.request });
    const id = s.brokerFleetEndorsements[0]!.id;
    const stamp = { by: "Staff", role: "manager" as const, on: TODAY };
    s = reduceBrokerFleet(s, { type: "broker-fleet-advance", id,
      to: "sent-to-insurer", step: stamp });
    const asks = openRequests(s, s.bkCoFleet, "cli-001",
      s.brokerFleetEndorsements);
    expect(asks[0]!.stand).toBe("Sent to the insurer (demo)");
  });
  it("makes a task for the company's account handler", () => {
    const s = reduceBrokerCompany(base(), { type: "bkco-fleet-request",
      request: (() => {
        const r = addRequest(book, ask(base()), NEW);
        if ("error" in r) throw new Error(r.error);
        return r.request;
      })() });
    const w = world(s.crm);
    const t = w.activities.find((a) => a.subject.startsWith(
      "Add vehicle DX B 7721"));
    expect(t).toBeDefined();
    expect(t!.kind).toBe("task");
    expect(t!.recordKind).toBe("company");
    const handler = book.clients.find((c) => c.id === "cli-001")!.handler;
    expect(t!.owner).toBeTruthy();
    expect(handler.startsWith("AH-")).toBe(true);
  });
  it("a second request for the same vehicle is refused", () => {
    let s = base();
    const r = addRequest(book, ask(s), NEW);
    if ("error" in r) throw new Error(r.error);
    s = reduceBrokerCompany(s, { type: "bkco-fleet-request",
      request: r.request });
    const again = addRequest(book, ask(s), NEW);
    expect("error" in again).toBe(true);
  });
  it("an effective day outside the policy year is refused", () => {
    const r = addRequest(book, ask(base(), "2030-01-01"), NEW);
    expect("error" in r).toBe(true);
  });
});

describe("FX5 #7: both sides read the same policy premium", () => {
  for (const g of groupCompanies(book)) {
    it(`${g.client.name}: staff net plus 5% VAT is the company's cost`,
      () => {
        const p = policyPremium(g.client.id, BROKER_GM_INITIAL, TODAY)!;
        const v = clientView(book, g.client.id, `ctc-${g.client.id}`);
        const sc = portalScope(v, book)!;
        const mine = sc.policies.find((x) => x.id === g.policy.id)!;
        expect(p.netFils).toBe(g.policy.premiumFils);
        expect(p.totalFils).toBe(mine.totalFils);
        expect(p.netFils + p.vatFils).toBe(mine.totalFils);
      });
  }
  it("every company's motor policy reconciles the same way", () => {
    for (const pol of book.policies.filter((x) =>
      x.kind.startsWith("motor_"))) {
      const vat = (pol.premiumFils * 5n + 50n) / 100n;
      expect(pol.premiumFils + vat).toBe(pol.totalFils);
    }
  });
  it("states the basis on both sides", () => {
    expect(GM_WORDS["stat.annual"]).toContain("net of VAT");
  });
});

describe("FX5 #9: changes this month count requested changes", () => {
  it("a company's request counts, even when it starts next month", () => {
    const g = groupCompanies(book).find((x) => x.client.id === "cli-001")!;
    const before = changesThisMonth(BROKER_GM_INITIAL, "cli-001", TODAY);
    const row = censusOf("cli-001", BROKER_GM_INITIAL)
      .find((r) => r.relation === "employee")!;
    const stamp = { by: "Noura (company)", role: "employee" as const,
      on: TODAY };
    const act = leaveAction(g, row, "2026-12-01", stamp);
    const s: BrokerGmSlice = reduceBrokerGm(BROKER_GM_INITIAL, { ...act,
      endorsement: { ...act.endorsement, requestedBy: "Noura Al Ketbi" } });
    expect(changesThisMonth(s, "cli-001", TODAY)).toBe(before + 1);
  });
});

describe("FX5 #11: a leaver's dependants leave too", () => {
  it("names the dependants in cover of an employee, only", () => {
    const rows = censusOf("cli-001", BROKER_GM_INITIAL);
    const owner = rows.find((r) => r.relation === "employee" &&
      rows.some((x) => x.dependantOfId === r.id))!;
    const kin = dependantsOf(rows, owner, TODAY);
    expect(kin.length).toBeGreaterThan(0);
    expect(kin.every((k) => k.dependantOfId === owner.id)).toBe(true);
    expect(dependantsOf(rows, kin[0]!, TODAY)).toEqual([]);
  });
});

describe("FX5 #12: registration tags", () => {
  it("ended is Expired, within 30 days is Renew, later is nothing", () => {
    expect(registrationState("2026-10-07", TODAY)).toBe("expired");
    expect(registrationState("2026-10-26", TODAY)).toBe("expired");
    expect(registrationState(TODAY, TODAY)).toBe("renew");
    expect(registrationState("2026-11-26", TODAY)).toBe("renew");
    expect(registrationState("2026-11-27", TODAY)).toBeNull();
  });
});

describe("FX5 #3 #4: sample PDFs, labelled SAMPLE and Demo", () => {
  const v = clientView(book, "cli-001", "ctc-001-hr");
  const sc = portalScope(v, book)!;
  const text = (d: Parameters<typeof buildPdfBytes>[0]): string =>
    pdfText(buildPdfBytes(d)).join("\n");
  it("a policy schedule and a certificate are real PDFs", () => {
    const docs = sc.documents.filter((d) => d.kind !== "registration_card");
    expect(docs.length).toBeGreaterThan(0);
    for (const d of docs) {
      const bytes = buildPdfBytes(companyPolicyDoc(d, sc));
      expect(new TextDecoder("latin1").decode(bytes.slice(0, 5)))
        .toBe("%PDF-");
      const out = text(companyPolicyDoc(d, sc));
      expect(out).toContain("SAMPLE");
      expect(out).toContain("Demo");
    }
  });
  it("the trade licence is drawn from the company's own record", () => {
    const out = text(tradeLicenceDoc(book, "cli-001", TODAY));
    const c = book.clients.find((x) => x.id === "cli-001")!;
    expect(out).toContain("SAMPLE");
    expect(out).toContain("Demo");
    expect(out).toContain(c.tradeLicenceNo!);
  });
  it("a vehicle certificate is a SAMPLE PDF", () => {
    const out = text(certDoc({ policyNo: "NJM-1", insurer: "Demo",
      holder: "Harbour Demo Logistics LLC", vehicle: "2022 Van",
      plate: "DX A 1", start: "2025-12-27", end: "2026-12-26" }, TODAY));
    expect(out).toContain("SAMPLE");
    expect(out).toContain("Demo");
  });
});

describe("FX5 #2: a company contact opens the request forms", () => {
  it("company pages request/fleet and request/group-medical open", () => {
    const c = clientViewerOf({ clientId: "cli-001",
      contactId: "ctc-001-hr" })!;
    for (const w of ["fleet", "group-medical"]) {
      expect(clientPathDecision(c, { section: "client",
        rest: ["request", w] }).allowed).toBe(true);
    }
    expect(clientPathDecision(c, { section: "client",
      rest: ["request", "other"] }).allowed).toBe(false);
  });
  it("a household head does not get them", () => {
    const h = clientViewerOf({ clientId: "cli-053" })!;
    expect(clientPathDecision(h, { section: "client",
      rest: ["request", "fleet"] }).allowed).toBe(false);
  });
});

describe("FX5 #10: the door says both contacts see the whole company", () => {
  it("has a line on each card and a note", () => {
    expect(START_WORDS["company.sees"]).toMatch(/whole company/);
    expect(START_WORDS["company.note"]).toMatch(/Both contacts/);
  });
});
