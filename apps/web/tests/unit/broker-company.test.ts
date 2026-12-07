import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  clientIdOf, clientPathDecision, contactIdOf, clientWord,
} from "../../src/broker-client/access";
import { COMPANY_CONTACTS } from "../../src/broker-client/contacts";
import { clientView, medicalClaimCount }
  from "../../src/broker-client/scope";
import {
  brokerBook, clientSeatOffered, clientViewerOf,
} from "../../src/broker-client/viewer";
import { addAction, leaveAction } from "../../src/broker-group-medical/build";
import { censusOf } from "../../src/broker-group-medical/census";
import { historyOf } from "../../src/broker-group-medical/history";
import { companyOf } from "../../src/broker-group-medical/source";
import {
  BROKER_GM_INITIAL, reduceBrokerGm,
} from "../../src/broker-group-medical/state";
import { oppPortOfPipeline } from "../../src/crm/opp-port";
import { setOppPort } from "../../src/kernel/opp-port";
import { crmStart } from "../../src/crm/start";
import { world } from "../../src/crm/world";
import {
  BROKER_COMPANY_INITIAL, reduceBrokerCompany,
} from "../../src/broker-company/state";
import { markedByCompany, membersOf, openRequests }
  from "../../src/broker-company/view";
import type { DemoState } from "../../src/demo/state";
import {
  CENSUS_SAMPLE, VEHICLE_SAMPLE, aedToFils, readCensus, readVehicles,
  summariseCensus,
} from "../../src/broker-funnel/corporate/parse";
import {
  DESK_OWNER, fleetRequestIn, groupMedicalRequestIn, type CompanyForm,
} from "../../src/broker-funnel/corporate/submit";
import { setTenantConfig } from "../../src/tenant/tenant";

const TODAY = "2026-10-27";
const book = brokerBook();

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

describe("a company contact sees only its company", () => {
  const v = clientView(book, "cli-001", "ctc-001-hr");
  it("reads the company's own policies, vehicles and invoices only", () => {
    expect(v.scope.isCompany).toBe(true);
    expect(v.policies.map((p) => p.id).sort())
      .toEqual(["pol-gm-01", "pol-mf-02"]);
    expect(v.vehicles.every((x) => x.ownerId === "cli-001")).toBe(true);
    expect(v.invoices.every((i) => i.clientId === "cli-001")).toBe(true);
    expect(v.people.map((p) => p.id)).toEqual(["cli-001"]);
  });
  it("carries no commission, producer or employee medical detail", () => {
    const text = JSON.stringify(v, (_k, x) => typeof x === "bigint"
      ? String(x) : x);
    for (const word of ["commission", "producer", "followUps",
      "emiratesId", "annualPremiumFils", "memberIds"]) {
      expect(text.includes(word), word).toBe(false);
    }
    expect(v.claims.every((c) => c.kind === "motor")).toBe(true);
    const all = book.claims.filter((c) => c.clientId === "cli-001");
    expect(medicalClaimCount(book, v.scope)).toBe(all.filter((c) =>
      c.kind !== "motor").length);
    expect(medicalClaimCount(book, clientView(book, "cli-053").scope))
      .toBe(0);
  });
  it("another company's contact reads another company", () => {
    const w = clientView(book, "cli-002", "ctc-002-adm");
    expect(w.policies.some((p) => p.id === "pol-gm-01")).toBe(false);
    expect(w.vehicles.some((x) => v.vehicles.some((y) => y.id === x.id)))
      .toBe(false);
  });
  it("a household head is not a company and is refused its pages", () => {
    const h = clientViewerOf({ clientId: "cli-053" })!;
    expect(h.scope.isCompany).toBe(false);
    for (const rest of [["members"], ["fleet"]]) {
      expect(clientPathDecision(h, { section: "client", rest }).allowed)
        .toBe(false);
    }
    const c = clientViewerOf({ clientId: "cli-001",
      contactId: "ctc-001-hr" })!;
    for (const rest of [["members"], ["fleet"], ["payments"]]) {
      expect(clientPathDecision(c, { section: "client", rest }).allowed)
        .toBe(true);
    }
    expect(clientPathDecision(c, { section: "client",
      rest: ["cover", "pol-001"] }).allowed).toBe(false);
  });
});

describe("company sign-in", () => {
  it("words round trip and map each contact to its own company", () => {
    const w = clientWord("cli-001", "ctc-001-ops");
    expect(clientIdOf(w)).toBe("cli-001");
    expect(contactIdOf(w)).toBe("ctc-001-ops");
    expect(contactIdOf("client:cli-053")).toBeNull();
    expect(clientSeatOffered("cli-001", "ctc-001-ops")).toBe(true);
    expect(clientSeatOffered("cli-001", "ctc-002-adm")).toBe(false);
    expect(clientSeatOffered("cli-001", null)).toBe(false);
    expect(clientSeatOffered("cli-053", null)).toBe(true);
  });
  it("contact names are fictional and clash with nobody in the book", () => {
    const taken = new Set([...book.clients.map((c) => c.name),
      ...book.members.map((m) => m.name)]);
    for (const c of COMPANY_CONTACTS) {
      expect(taken.has(c.name), c.name).toBe(false);
      expect(book.clients.some((x) => x.id === c.companyId &&
        x.kind === "company")).toBe(true);
    }
  });
});

describe("what the company asks for reaches the staff pages", () => {
  const co = companyOf("cli-001")!;
  const stamp = { by: "Noura Al Ketbi (company)", role: "employee" as const,
    on: TODAY };
  const input = { name: "Samir Qadri", relation: "employee" as const,
    gender: "male" as const, dob: "1990-05-05", emiratesId:
      "784-1990-1234567-1", emirate: "Dubai" as const,
  visaExpiry: "2028-01-01", joinedOn: "2026-11-01" };

  it("a joiner becomes an endorsement marked as the company's", () => {
    const a = markedByCompany(addAction(co, input, 1, stamp), "Noura");
    const s = reduceBrokerGm(BROKER_GM_INITIAL, a);
    expect(s.gmEndorsements[0]!.status).toBe("requested");
    const row = historyOf("cli-001", s).find((r) => r.subjectName ===
      "Samir Qadri")!;
    expect(row.requestedBy).toBe("Noura");
    expect(openRequests(s, [], "cli-001")[0]!.next).toMatch(/handler/);
    const mem = membersOf("cli-001", s, "Plan", TODAY)
      .find((m) => m.name === "Samir Qadri")!;
    expect(mem.state).toBe("joining");
  });
  it("a leaver is a request and shows as leaving", () => {
    const row = censusOf("cli-001", BROKER_GM_INITIAL)
      .find((r) => r.relation === "employee" && r.leftOn === null)!;
    const a = markedByCompany(leaveAction(co, row, "2026-11-15", stamp),
      "Noura");
    const s = reduceBrokerGm(BROKER_GM_INITIAL, a);
    expect(membersOf("cli-001", s, "Plan", TODAY)
      .find((m) => m.id === row.id)!.state).toBe("leaving");
  });
  it("a staff-raised endorsement is not marked", () => {
    const s = reduceBrokerGm(BROKER_GM_INITIAL, addAction(co, input, 1,
      stamp));
    expect(s.gmEndorsements[0]!.requestedBy).toBeUndefined();
  });
  it("members carry no date of birth, Emirates ID or premium", () => {
    const m = membersOf("cli-001", BROKER_GM_INITIAL, "Plan", TODAY)[0]!;
    expect(Object.keys(m).sort()).toEqual(["category", "dependantOfId",
      "id", "joinedOn", "leavingOn", "name", "plan", "relation", "state",
      "step"]);
  });
});

const base = (): DemoState => ({ role: "employee", seatGrants: [],
  readOnly: false, clientId: null, crm: crmStart(),
  ...BROKER_COMPANY_INITIAL }) as unknown as DemoState;

describe("fleet change requests", () => {
  const req = { companyId: "cli-001", kind: "fleet-add" as const,
    vehicle: { make: "Nissan", model: "Urvan", year: 2026,
      valueFils: aedToFils("90000")!, plate: "DX A 9001" },
    vehicleId: null, plate: "DX A 9001", effectiveOn: TODAY,
    note: "", by: "Rashid Karim", on: TODAY };
  it("is recorded once and the handler takes it up", () => {
    let s = reduceBrokerCompany(base(), { type: "bkco-fleet-request",
      request: req });
    s = reduceBrokerCompany(s, { type: "bkco-fleet-request",
      request: req });
    expect(s.bkCoFleet).toHaveLength(1);
    s = reduceBrokerCompany(s, { type: "bkco-fleet-take",
      id: s.bkCoFleet[0]!.id });
    expect(s.bkCoFleet[0]!.status).toBe("taken");
  });
});

describe("a corporate quote request", () => {
  const form: CompanyForm = { company: "Falcon Demo Cargo LLC",
    contact: "Hind Sabry", email: "hind@falcon.demo.example",
    phone: "+971 4 555 0100", emirate: "Dubai",
    licenceFile: "trade-licence-sample.pdf",
    currentInsurer: "Najma Demo Insurance", renewalOn: "2026-12-20" };
  it("makes an opportunity and the task to prepare the quotation", () => {
    const rows = readCensus(CENSUS_SAMPLE, TODAY).rows;
    const r = groupMedicalRequestIn(form, summariseCensus(rows, TODAY),
      "Standard network", "census-sample.csv", TODAY);
    const s0 = base();
    const s = reduceBrokerCompany(s0, { type: "bkco-quote-request",
      request: r });
    expect(s.bkCoQuotes).toHaveLength(1);
    const w = world(s.crm);
    const opp = w.opps.find((o) => o.id === s.bkCoQuotes[0]!.oppId)!;
    expect(opp.name).toContain("Falcon Demo Cargo LLC");
    expect(opp.offerType).toBe("medical-group");
    expect(opp.note).toContain("8 members");
    const task = w.activities.find((a) => a.recordId === opp.id)!;
    expect(task.subject).toBe("Prepare the quotation");
    expect(task.owner).toBe(DESK_OWNER);
    expect(task.doneOn).toBeNull();
  });
  it("a fleet request summarises the vehicle list", () => {
    const rows = readVehicles(VEHICLE_SAMPLE, TODAY).rows;
    const r = fleetRequestIn(form, rows, "vehicles-sample.csv", TODAY);
    const s = reduceBrokerCompany(base(), { type: "bkco-quote-request",
      request: r });
    const opp = world(s.crm).opps.find((o) =>
      o.id === s.bkCoQuotes[0]!.oppId)!;
    expect(opp.note).toContain("6 vehicles");
    expect(opp.value).toBeGreaterThan(0);
  });
});

describe("reading the company files", () => {
  it("reads the sample vehicle list", () => {
    const r = readVehicles(VEHICLE_SAMPLE, TODAY);
    expect(r.problems).toEqual([]);
    expect(r.rows).toHaveLength(6);
    expect(r.rows[0]!.valueFils).toBe(8_450_000n);
  });
  it("names the row of a vehicle that cannot be read", () => {
    const r = readVehicles("make,model,year,value_aed,plate\n" +
      "Nissan,Urvan,1850,80000,DX A 1\nFord,Transit,2023,abc,DX A 2\n" +
      "Kia,Carnival,2024,70000,DX A 3", TODAY);
    expect(r.rows).toHaveLength(1);
    expect(r.problems).toEqual(["Row 2: the year is not valid.",
      "Row 3: the value is not valid."]);
  });
  it("refuses a file with the wrong first row", () => {
    expect(readVehicles("a,b\n1,2", TODAY).problems[0]).toMatch(/first row/);
    expect(readCensus("", TODAY).problems).toEqual(["The file is empty."]);
  });
  it("sums the census by band, gender, category and dependants", () => {
    const r = readCensus(CENSUS_SAMPLE, TODAY);
    expect(r.problems).toEqual([]);
    const s = summariseCensus(r.rows, TODAY);
    expect(s.members).toBe(8);
    expect(s.employees).toBe(5);
    expect(s.dependants).toBe(3);
    expect(s.byGender).toEqual({ female: 4, male: 4 });
    expect(s.byCategory).toEqual({ A: 4, B: 3, C: 1 });
    expect(s.byAgeBand["0-17"]).toBe(1);
  });
  it("money is whole fils", () => {
    expect(aedToFils("84,500")).toBe(8_450_000n);
    expect(aedToFils("10.5")).toBe(1050n);
    expect(aedToFils("-5")).toBeNull();
  });
});
