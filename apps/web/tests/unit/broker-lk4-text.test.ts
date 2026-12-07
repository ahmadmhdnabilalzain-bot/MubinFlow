import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  countOf, dayWords, plainTitle, staffName, whenWords,
} from "../../src/broker-links/text";
import { brokerBook } from "../../src/broker-clients/source";
import { oppLine } from "../../src/broker-quotes/opp";
import type { IssueAction } from "../../src/crm/actions";
import { reduceCrm, type CrmHost } from "../../src/crm/state";
import { crmStart } from "../../src/crm/start";
import { setTenantConfig } from "../../src/tenant/tenant";
import { GM } from "../helpers/crm-walk";

beforeEach(() => {
  const r = resolvePack(PACKS["sahra"]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config as TenantConfig);
});
afterEach(() => setTenantConfig(null));

describe("words for dates, counts and people", () => {
  it("a date reads as words, never as ISO", () => {
    expect(dayWords("2026-10-26")).toBe("26 October 2026");
    expect(dayWords("2020-10-07")).toBe("7 October 2020");
    expect(dayWords("2026-10-09T08:06")).toBe("9 October 2026");
    expect(dayWords("")).toBe("");
  });

  it("a timestamp carries its time of day", () => {
    expect(whenWords("2026-10-26T08:06")).toBe("26 October 2026, 08:06");
    expect(whenWords("2020-10-09 17:03")).toBe("9 October 2020, 17:03");
    expect(whenWords("2026-10-26")).toBe("26 October 2026");
  });

  it("counts take the right noun", () => {
    expect(countOf(1, "invoice", "invoices")).toBe("1 invoice");
    expect(countOf(2, "invoice", "invoices")).toBe("2 invoices");
    expect(countOf(0, "invoice", "invoices")).toBe("0 invoices");
  });

  it("a staff slot is a person's name, not a code", () => {
    for (const slot of ["PR-01", "PR-03", "AH-01", "AH-02", "PB-01"]) {
      const n = staffName(slot);
      expect(n).not.toBe(slot);
      expect(n).not.toMatch(/\d/);
    }
    expect(staffName("PB-01")).toBe("Yousef Al Hammadi");
    expect(staffName("XX-99")).toBe("XX-99");
  });

  it("a sample document title reads in plain case", () => {
    expect(plainTitle("Emirates ID (SAMPLE)")).toBe("Emirates ID (sample)");
    expect(plainTitle("Policy schedule POL-076 (SAMPLE)"))
      .toBe("Policy schedule POL-076 (sample)");
  });
});

describe("the opportunity line of a quotation", () => {
  const book = brokerBook();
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
});
