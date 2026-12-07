import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readyToPlace } from "../../src/crm/issue-logic";
import type { IssueAction } from "../../src/crm/actions";
import { reduceCrm, type CrmHost } from "../../src/crm/state";
import { crmStart } from "../../src/crm/start";
import { world } from "../../src/crm/world";
import { setTenantConfig } from "../../src/tenant/tenant";
import { GM } from "../helpers/crm-walk";

/** A client's acceptance reaches Bind and issue (W12b to W3). */
const base = { quoteId: "bq-0001", clientName: "Test Prospect",
  offerType: "motor-comprehensive", offerLabel: "Motor",
  insurerName: "Najma Demo Insurance", planName: "Comprehensive",
  premiumFils: 142_000, feeFils: 15_000, validUntil: "2026-11-12",
  by: "emp-012", on: "2026-10-28" } as const;
const acc = (oppId: string | null): IssueAction =>
  ({ type: "broker-desk-accept", oppId, ...base });
const start = (): CrmHost => ({ ...GM, crm: crmStart() });
const ready = (s: CrmHost) => readyToPlace(world(s.crm),
  s.crm.placements ?? []);

beforeEach(() => {
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
});
afterEach(() => setTenantConfig(null));

describe("acceptance on the desk", () => {
  it("a prospect gets an opportunity at binding on the list", () => {
    const s0 = start();
    const s1 = reduceCrm(s0, acc(null));
    const r = ready(s1);
    expect(r.length).toBe(ready(s0).length + 1);
    const mine = r.find((x) => x.opp.id === "bq-opp-bq-0001")!;
    expect(mine.opp.stage).toBe("binding");
    expect(mine.quote.current.lines[0]!.description)
      .toBe("Najma Demo Insurance: Comprehensive");
    expect(mine.quote.current.lines[0]!.unit).toBe(142_000);
  });

  it("an existing opportunity moves to binding and lists once", () => {
    const s0 = start();
    const opp = world(s0.crm).opps.find((o) =>
      o.stage === "insurer-submission")!;
    const s1 = reduceCrm(s0, acc(opp.id.slice(2)));
    expect(ready(s1).filter((x) => x.opp.id === opp.id)).toHaveLength(1);
    const s2 = reduceCrm(s1, { type: "broker-desk-unaccept",
      oppId: opp.id.slice(2), quoteId: base.quoteId, by: base.by,
      on: base.on });
    expect(world(s2.crm).opps.find((o) => o.id === opp.id)!.stage)
      .toBe("insurer-submission");
    expect(ready(s2)).toHaveLength(ready(s0).length);
  });

  it("undo removes a prospect's opportunity", () => {
    const s1 = reduceCrm(start(), acc(null));
    const s2 = reduceCrm(s1, { type: "broker-desk-unaccept", oppId: null,
      quoteId: base.quoteId, by: base.by, on: base.on });
    expect(world(s2.crm).opps.some((o) => o.id === "bq-opp-bq-0001"))
      .toBe(false);
  });
});
