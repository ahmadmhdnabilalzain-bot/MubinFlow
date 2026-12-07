import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { brokerBook } from "../../src/broker-clients/source";
import {
  claimRef, deskOppHref, deskOppId, oppOfCrm, policyOfRenewal,
  relatedOfClaim, relatedOfDocument,
  relatedOfInvoice, relatedOfPolicy, relatedOfQuote, relatedOfVehicle,
  type Group,
} from "../../src/broker-links/model";
import {
  KINDS, LISTS, whereOf, type RecordKind, type Ref,
} from "../../src/broker-links/targets";
import { linkFor, listLinkFor } from "../../src/broker-links/useLinks";
import { oppLine } from "../../src/broker-quotes/opp";
import { staffName } from "../../src/broker-links/text";
import { staffNames } from "../../src/demo/data/by-workforce";
import { SLOT_EMP } from "../../src/crm/broker-seed";
import type { IssueAction } from "../../src/crm/actions";
import { reduceCrm, type CrmHost } from "../../src/crm/state";
import { crmStart } from "../../src/crm/start";
import { setTenantConfig } from "../../src/tenant/tenant";
import { GM } from "../helpers/crm-walk";
import { mayOpenMedicalClaims } from "../../src/broker-medical-claims/access";
import { crmAccess } from "../../src/crm/access";
import type { Role } from "../../src/demo/state";
import type { GrantId } from "../../src/nav/seats";
import type { Seat } from "../../src/nav/seats";

const seat = (role: Role, extra: Partial<Seat> = {}): Seat =>
  ({ role, grants: [], ...extra });
const book = brokerBook();
const ROLES: Role[] = ["gm", "manager", "employee", "hr", "it"];

const SAMPLE: Ref[] = [
  { kind: "client", id: "cli-021" },
  { kind: "policy", id: "p", clientId: "cli-021" },
  { kind: "vehicle", id: "v", clientId: "cli-021" },
  { kind: "document", id: "d", clientId: "cli-021" },
  { kind: "quotation", id: "q-1" },
  { kind: "opportunity", id: "opp-001", lead: false },
  { kind: "motor-claim", id: "c" }, { kind: "medical-claim", id: "c" },
  { kind: "endorsement", id: "e", companyId: "cli-001" },
  { kind: "invoice", id: "i" }, { kind: "payment-link", id: "i" },
  { kind: "statement", id: "s" }, { kind: "thread", id: "cli-021" },
];

describe("route table", () => {
  it("has one entry for every record kind, and a sample for each", () => {
    expect(SAMPLE.map((r) => r.kind).sort())
      .toEqual(Object.keys(KINDS).sort());
  });

  it("builds the page each record opens", () => {
    const at = (r: Ref): string => {
      const w = whereOf(r);
      return [w.section, ...w.rest].join("/");
    };
    expect(at({ kind: "policy", id: "P1", clientId: "C1" }))
      .toBe("broker/clients/C1/policy/P1");
    expect(at({ kind: "quotation", id: "Q1" })).toBe("broker/quotes/Q1");
    expect(at({ kind: "motor-claim", id: "M1" }))
      .toBe("broker-motorclaims/claims/M1");
    expect(at({ kind: "medical-claim", id: "M1" }))
      .toBe("broker-medical-claims/M1");
    expect(at({ kind: "invoice", id: "I1" })).toBe("bkprem/invoice/I1");
    expect(at({ kind: "opportunity", id: "opp-1", lead: false }))
      .toBe("crm/opportunities/b-opp-1");
    expect(at({ kind: "opportunity", id: "opp-1", lead: true }))
      .toBe("crm/leads/b-lead-opp-1");
    expect(at({ kind: "thread", id: "C1" })).toBe("broker-comms/client/C1");
  });

  it("lists every route in docs/broker/ROUTES.md", () => {
    const doc = readFileSync(join(__dirname, "../../../../docs/broker/" +
      "ROUTES.md"), "utf8");
    for (const [kind, k] of Object.entries(KINDS)) {
      expect(doc, kind).toContain(k.route);
      expect(doc, kind).toContain(k.owner);
    }
  });
});

describe("who gets a link", () => {
  const href = (role: Role, r: Ref): string | null =>
    linkFor(seat(role), true, r);

  it("gives the broker seats the links they may open", () => {
    for (const role of ["gm", "manager", "employee"] as Role[]) {
      for (const r of SAMPLE) {
        if (r.kind === "statement" && role !== "gm") continue;
        expect(href(role, r), `${role} ${r.kind}`).not.toBeNull();
      }
    }
  });

  it("never sends HR or IT to a page that refuses the seat", () => {
    for (const r of SAMPLE) expect(href("it", r), r.kind).toBeNull();
    for (const k of ["quotation", "motor-claim", "medical-claim",
      "thread", "endorsement"] as RecordKind[]) {
      const r = SAMPLE.find((x) => x.kind === k)!;
      expect(href("hr", r), k).toBeNull();
    }
    expect(href("hr", { kind: "client", id: "cli-021" })).not.toBeNull();
    expect(href("hr", { kind: "invoice", id: "i" })).not.toBeNull();
  });

  it("agrees with the medical claims page's own rule", () => {
    for (const role of ROLES) {
      expect(href(role, { kind: "medical-claim", id: "c" }) !== null)
        .toBe(mayOpenMedicalClaims(role, "broker"));
    }
  });

  it("gives a client seat, a support seat and a bank company none", () => {
    const client = { kind: "client", id: "cli-021" } as const;
    expect(linkFor(seat("gm", { client: { id: "cli-021" } as never }),
      true, client)).toBeNull();
    expect(linkFor(seat("gm", { support: { id: "x" } as never }), true,
      client)).toBeNull();
    for (const r of SAMPLE) {
      expect(linkFor(seat("gm"), false, r), r.kind).toBeNull();
    }
    expect(listLinkFor(seat("gm"), false, "clients")).toBeNull();
  });

  it("agrees with the CRM's own rule for opportunities and renewals", () => {
    const grants: GrantId[][] = [[], ["sales_manager"], ["sales_rep"],
      ["finance_officer"], ["accountant"]];
    for (const role of ROLES) {
      for (const g of grants) {
        for (const readOnly of [false, true]) {
          const x = seat(role, { grants: g, ...(readOnly
            ? { readOnly: true } : {}) });
          const want = crmAccess({ role, grants: g, readOnly,
            broker: true }) !== "none";
          const opp = linkFor(x, true, { kind: "opportunity", id: "o",
            lead: false });
          expect(opp !== null, `${role} ${g} ${readOnly}`).toBe(want);
          if (!want) expect(listLinkFor(x, true, "renewals")).toBeNull();
        }
      }
    }
    expect(linkFor(seat("it"), true, { kind: "opportunity", id: "o",
      lead: false })).toBeNull();
  });

  it("gives the back office the commission pages and gm too", () => {
    const st = { kind: "statement", id: "s" } as const;
    expect(linkFor(seat("employee", { grants: ["finance_officer"] }), true,
      st)).not.toBeNull();
    expect(linkFor(seat("manager"), true, st)).toBeNull();
  });

  it("opens the lists the figures point at", () => {
    expect(listLinkFor(seat("gm"), true, "past-due"))
      .toBe("#/bkprem/past-due");
    expect(listLinkFor(seat("manager"), true, "statements")).toBeNull();
    expect(Object.keys(LISTS).length).toBeGreaterThan(5);
  });
});

/** Every related record exists in the book and is the client's own. */
function check(groups: Group[], clientIds: Set<string>): void {
  for (const g of groups) {
    for (const i of g.items) {
      const r = i.ref;
      if (r.kind === "client") {
        expect(book.clients.some((c) => c.id === r.id)).toBe(true);
      }
      if (r.kind === "policy") {
        const p = book.policies.find((x) => x.id === r.id);
        expect(p, r.id).toBeDefined();
        expect(r.clientId).toBe(p!.clientId);
      }
      if (r.kind === "vehicle") {
        const v = book.vehicles.find((x) => x.id === r.id);
        expect(v, r.id).toBeDefined();
        expect(clientIds.has(v!.ownerId)).toBe(true);
      }
      if (r.kind === "invoice") {
        const inv = book.invoices.find((x) => x.id === r.id);
        expect(inv, r.id).toBeDefined();
        expect(clientIds.has(inv!.clientId)).toBe(true);
      }
      if (r.kind === "quotation") {
        expect(book.quotes.some((q) => q.id === r.id), r.id).toBe(true);
      }
      if (r.kind === "motor-claim" || r.kind === "medical-claim") {
        const c = book.claims.find((x) => x.id === r.id);
        expect(c, r.id).toBeDefined();
        expect(claimRef(c!).kind).toBe(r.kind);
        expect(clientIds.has(c!.clientId)).toBe(true);
      }
    }
  }
}

describe("related records", () => {
  it("a policy shows its client, claims, invoices and quotations", () => {
    let withAll = 0;
    for (const p of book.policies) {
      const gs = relatedOfPolicy(book, p.id);
      check(gs, new Set([p.clientId]));
      const ids = gs.map((g) => g.id);
      expect(ids).toContain("client");
      if (ids.includes("claims") && ids.includes("invoices") &&
        ids.includes("quotations")) withAll++;
    }
    expect(withAll).toBeGreaterThan(0);
    const claimed = book.claims[0]!;
    const claims = relatedOfPolicy(book, claimed.policyId)
      .find((g) => g.id === "claims")!;
    expect(claims.items.map((i) => i.key)).toContain(claimed.id);
  });

  it("a claim shows its client, policy and vehicle", () => {
    for (const c of book.claims) {
      const gs = relatedOfClaim(book, c.id);
      check(gs, new Set([c.clientId]));
      expect(gs.map((g) => g.id)).toEqual(
        c.motor === undefined ? ["client", "policy"]
          : ["client", "policy", "vehicle"]);
    }
  });

  it("a quotation shows its client and opportunity", () => {
    const q = book.quotes.find((x) => book.opportunities.some((o) =>
      o.quoteIds.includes(x.id) && o.clientId !== undefined))!;
    const gs = relatedOfQuote(book, q.id);
    expect(gs.map((g) => g.id)).toEqual(["client", "opportunity"]);
  });

  it("vehicles, documents and invoices show their owners", () => {
    const v = book.vehicles[0]!;
    expect(relatedOfVehicle(book, v.id)[0]!.id).toBe("client");
    const d = book.documents[0]!;
    expect(relatedOfDocument(book, d.id)[0]!.id).toBe("client");
    const i = book.invoices[0]!;
    expect(relatedOfInvoice(book, i.id)[0]!.id).toBe("client");
    expect(relatedOfPolicy(book, "nope")).toEqual([]);
  });

  it("a renewal finds the policy that is ending and the opportunity",
    () => {
      const opps = book.opportunities.filter((x) =>
        x.stage === "issued" && x.clientId !== undefined);
      let found = 0;
      for (const o of opps) {
        const p = policyOfRenewal(book, o.id);
        if (p === null) continue;
        found++;
        expect(p.clientId).toBe(o.clientId);
        expect(p.kind.startsWith("motor")).toBe(o.line === "motor");
        expect(oppOfCrm(book, `b-${o.id}`)?.id).toBe(o.id);
      }
      expect(found).toBeGreaterThan(0);
      expect(oppOfCrm(book, "nope")).toBeNull();
    });
});

describe("the opportunity line of a quotation", () => {
  beforeEach(() => {
    const r = resolvePack(PACKS["sahra"]!);
    if (!r.ok) throw new Error(JSON.stringify(r.problems));
    setTenantConfig(r.config as TenantConfig);
  });
  afterEach(() => setTenantConfig(null));
  const accept: IssueAction = { type: "broker-desk-accept", oppId: null,
    quoteId: "bq-0001", clientName: "Test Prospect",
    offerType: "motor-comprehensive", offerLabel: "Motor",
    insurerName: "Najma Demo Insurance", planName: "Comprehensive",
    premiumFils: 142_000, feeFils: 15_000, validUntil: "2026-11-12",
    by: "emp-012", on: "2026-10-28" };

  it("a data-set opportunity reads as client, line and stage", () => {
    const o = book.opportunities.find((x) => x.clientId !== undefined)!;
    const line = oppLine({ book, oppId: o.id, quoteId: "x", desk: [] });
    const name = book.clients.find((c) => c.id === o.clientId)!.name;
    expect(line.kind).toBe("data-set");
    expect(line.id).toBe(o.id);
    expect(line.text.startsWith(`${name}, ${o.line}, `)).toBe(true);
    expect(line.text).not.toContain(o.id);
  });

  it("a new prospect's quotation has no opportunity until accepted", () => {
    const before = oppLine({ book, oppId: null, quoteId: "bq-0001",
      desk: [] });
    expect(before).toEqual({ text: "", kind: "none", id: null });
  });

  it("after acceptance it names the opportunity the desk made", () => {
    const s: CrmHost = reduceCrm({ ...GM, crm: crmStart() }, accept);
    const line = oppLine({ book, oppId: null, quoteId: "bq-0001",
      desk: s.crm.opps });
    expect(line.kind).toBe("desk");
    expect(line.id).toBe("bq-opp-bq-0001");
    expect(line.text).toBe("Test Prospect: Motor, bind and issue");
  });

  it("taking the acceptance back removes the line again", () => {
    const s1 = reduceCrm({ ...GM, crm: crmStart() }, accept);
    const s2 = reduceCrm(s1, { type: "broker-desk-unaccept", oppId: null,
      quoteId: "bq-0001", by: "emp-012", on: "2026-10-28" });
    expect(oppLine({ book, oppId: null, quoteId: "bq-0001",
      desk: s2.crm.opps }).kind).toBe("none");
  });

  it("the desk's id and page follow the quotation number", () => {
    expect(deskOppId("bq-0001")).toBe("bq-opp-bq-0001");
    expect(deskOppHref("bq-opp-bq-0001"))
      .toBe("#/crm/opportunities/bq-opp-bq-0001");
  });

  it("each staff slot's person is the one the desk lists", () => {
    for (const [slot, emp] of Object.entries(SLOT_EMP)) {
      expect(staffName(slot))
        .toBe(staffNames()[Number(emp.slice(4)) - 1]);
    }
  });
});
