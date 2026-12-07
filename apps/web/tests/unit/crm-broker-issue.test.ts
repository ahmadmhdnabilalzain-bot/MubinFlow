import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  acceptedQuote, policyNumber, readyToPlace, stepOf, waitingFor,
}
  from "../../src/crm/issue-logic";
import type { IssueAction } from "../../src/crm/actions";
import { reduceCrm, type CrmHost } from "../../src/crm/state";
import { crmStart } from "../../src/crm/start";
import { world } from "../../src/crm/world";
import { setTenantConfig } from "../../src/tenant/tenant";
import { GM, seatOf } from "../helpers/crm-walk";

/** W3: bind and issue on the broker's CRM, driven by its own rules. */
const ON = "2026-10-28";
const BY = "emp-001";
const INS = "Demo Insurer";

const start = (): CrmHost => ({ ...GM, crm: crmStart() });
const run = (s: CrmHost, a: IssueAction): CrmHost => reduceCrm(s, a);
const placements = (s: CrmHost) => s.crm.placements ?? [];

beforeEach(() => {
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
});
afterEach(() => setTenantConfig(null));

describe("ready to place", () => {
  it("lists accepted quotations in binding, none in lead intake", () => {
    const s = start();
    const w = world(s.crm);
    const ready = readyToPlace(w, []);
    expect(ready.length).toBeGreaterThan(0);
    for (const r of ready) {
      expect(["quote-comparison", "binding"]).toContain(r.opp.stage);
      expect(acceptedQuote(w, r.opp.id)?.id).toBe(r.quote.id);
    }
  });
});

describe("place, issue, pay", () => {
  const first = (s: CrmHost) => readyToPlace(world(s.crm), [])[0]!;

  it("places an accepted quotation and records the placement", () => {
    const s0 = start();
    const { opp } = first(s0);
    const s1 = run(s0, { type: "crm-broker-place", oppId: opp.id,
      insurerId: "ins-1", by: BY, on: ON });
    const p = placements(s1);
    expect(p).toHaveLength(1);
    expect(stepOf(p[0]!)).toBe("placing");
    expect(p[0]!.totalFils).toBeGreaterThan(0);
    expect(world(s1.crm).opps.find((o) => o.id === opp.id)!.stage)
      .toBe("binding");
    expect(readyToPlace(world(s1.crm), p).some((r) => r.opp.id ===
      opp.id)).toBe(false);
  });

  it("refuses a second placement, an empty insurer and a bad day", () => {
    const s0 = start();
    const { opp } = first(s0);
    const place = (s: CrmHost, insurerId: string, on = ON) =>
      run(s, { type: "crm-broker-place", oppId: opp.id, insurerId,
        by: BY, on });
    expect(place(s0, "")).toBe(s0);
    expect(place(s0, "ins-1", "yesterday")).toBe(s0);
    const s1 = place(s0, "ins-1");
    expect(place(s1, "ins-1")).toBe(s1);
  });

  it("refuses a seat the CRM refuses", () => {
    const s0 = { ...start(), ...seatOf("employee") };
    const { opp } = first(s0);
    // Already in binding in the seed, so only the CRM move would be
    // asked: an opportunity not yet in binding is the refused case.
    const early = world(s0.crm).opps.find((o) =>
      o.stage === "quote-comparison")!;
    const s1 = run(s0, { type: "crm-broker-place", oppId: early.id,
      insurerId: "ins-1", by: BY, on: ON });
    expect(s1).toBe(s0);
    expect(opp.id).not.toBe("");
  });

  it("issues the policy number, moves to issued, starts the renewal",
    () => {
      const s0 = start();
      const { opp } = first(s0);
      let s = run(s0, { type: "crm-broker-place", oppId: opp.id,
        insurerId: "ins-1", by: BY, on: ON });
      const id = placements(s)[0]!.id;
      s = run(s, { type: "crm-broker-confirm", id, by: BY, on: ON });
      s = run(s, { type: "crm-broker-confirm", id, by: BY, on: ON });
    s = run(s, { type: "crm-broker-issue", id, insurer: INS, by: BY,
        on: ON });
      const p = placements(s)[0]!;
      expect(stepOf(p)).toBe("issued");
      expect(p.policyNo).toBe(policyNumber(opp.offerType, ON, 1));
      const w = world(s.crm);
      const o = w.opps.find((x) => x.id === opp.id)!;
      expect(o.stage).toBe("issued");
      expect(o.values["policy-number"]).toBe(p.policyNo);
      expect(w.renewals.some((r) => r.oppId === opp.id &&
        r.state === "open")).toBe(true);
      // Not twice.
      expect(run(s, { type: "crm-broker-issue", id, insurer: INS, by: BY,
        on: ON })).toBe(s);
    });

  it("makes the invoice and certificate numbers when paid, once", () => {
    const s0 = start();
    const { opp } = first(s0);
    let s = run(s0, { type: "crm-broker-place", oppId: opp.id,
      insurerId: "ins-1", by: BY, on: ON });
    const id = placements(s)[0]!.id;
    expect(run(s, { type: "crm-broker-paid", id, by: BY,
      on: ON })).toBe(s); // not issued yet
    s = run(s, { type: "crm-broker-confirm", id, by: BY, on: ON });
    s = run(s, { type: "crm-broker-issue", id, insurer: INS, by: BY,
        on: ON });
    s = run(s, { type: "crm-broker-paid", id, by: BY, on: ON });
    const p = placements(s)[0]!;
    expect(stepOf(p)).toBe("issued");
    expect(p.paidOn).toBe(ON);
    expect(p.invoiceNo).toMatch(/^INV-\d{4}$/);
    expect(p.certificateNo).toMatch(/^CERT-\d{4}$/);
    expect(run(s, { type: "crm-broker-paid", id, by: BY,
      on: ON })).toBe(s);
  });

  it("never changes the bank's CRM seed (the bank world is unchanged)",
    () => {
      setTenantConfig(null);
      const w = world(crmStart());
      expect(w.opps.every((o) => o.id.startsWith("opp-s"))).toBe(true);
    });
});

describe("waiting for a seat", () => {
  it("counts the producer's and back office's pending work", () => {
    const s0 = start();
    const ready = readyToPlace(world(s0.crm), []).length;
    expect(waitingFor(ready, [])).toEqual({ employee: ready,
      finance_officer: 0 });
    const { opp } = readyToPlace(world(s0.crm), [])[0]!;
    let s = run(s0, { type: "crm-broker-place", oppId: opp.id,
      insurerId: "ins-1", by: BY, on: ON });
    expect(waitingFor(ready - 1, placements(s)).employee).toBe(ready);
    const id = placements(s)[0]!.id;
    s = run(s, { type: "crm-broker-confirm", id, by: BY, on: ON });
    s = run(s, { type: "crm-broker-issue", id, insurer: INS, by: BY,
      on: ON });
    expect(waitingFor(0, placements(s)).finance_officer).toBe(1);
  });
});
