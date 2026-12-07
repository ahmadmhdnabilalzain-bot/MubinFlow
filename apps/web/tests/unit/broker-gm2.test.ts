import { describe, expect, it } from "vitest";
import {
  appliedOnly, censusOf, pendingOf, totalsOf,
} from "../../src/broker-group-medical/census";
import { addAction, leaveAction } from
  "../../src/broker-group-medical/build";
import { invoiceOf } from "../../src/broker-group-medical/invoice";
import { medicalPremium, ageBandOf, ageOn, companyOf } from
  "../../src/broker-group-medical/source";
import {
  BROKER_GM_INITIAL, nextStatus, reduceBrokerGm, type BrokerGmSlice, type GmStamp,
} from "../../src/broker-group-medical/state";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { relatedOfInvoice } from "../../src/broker-links/model";
import { NO_PREM } from "../../src/broker-premiums/world";

const STAMP: GmStamp = { by: "emp-x", role: "gm", on: "2026-10-27" };
const S0: BrokerGmSlice = { ...BROKER_GM_INITIAL };
const TODAY = "2026-10-27";
const c1 = companyOf("cli-001")!;

describe("AW7 #2: seed endorsements show their invoice", () => {
  it("links the data set's endorsements to INV-2026-00096/97/98", () => {
    const no = (id: string): string | undefined =>
      invoiceOf(NO_PREM, id)?.no;
    expect(no("end-001")).toBe("INV-2026-00096");
    expect(no("end-003")).toBe("INV-2026-00097");
    expect(no("end-004")).toBe("INV-2026-00098");
    expect(no("end-002")).toBeUndefined();
  });
});

describe("AW7 #4: the invoice page's Policy card uses words", () => {
  it("reads 'Medical, group. Renewal due', not raw state ids", () => {
    const b = buildBrokerBook();
    const inv = b.invoices.find((i) => i.policyId !== undefined &&
      b.policies.find((p) => p.id === i.policyId)?.kind ===
        "medical_group")!;
    const subs = relatedOfInvoice(b, inv.id).flatMap((g) => g.items)
      .map((i) => i.sub).join(" | ");
    expect(subs).not.toMatch(/medical_group|renewal-due|medical group/);
    expect(subs).toMatch(/Medical, group\. [A-Z]/);
  });
});

describe("AW7 #5: a premium is the band table at the priced age", () => {
  it("the same band is the same price, for every member", () => {
    const seen = new Map<string, bigint>();
    for (const id of ["cli-001", "cli-002", "cli-004"]) {
      const c = companyOf(id);
      if (c === undefined) continue;
      for (const r of censusOf(id, S0)) {
        expect(ageBandOf(ageOn(r.dob, r.pricedOn))).toBe(r.ageBand);
        expect(r.annualPremiumFils).toBe(
          medicalPremium(c.plan, ageOn(r.dob, r.pricedOn)));
        const k = `${id}|${r.ageBand}`;
        const had = seen.get(k);
        if (had !== undefined) expect(had).toBe(r.annualPremiumFils);
        seen.set(k, r.annualPremiumFils);
      }
    }
  });

  it("pinned census figures do not move", () => {
    const t = totalsOf(censusOf("cli-001", S0), TODAY);
    expect(t.members).toBe(73);
  });
});

describe("AW7 #6: requests do not change applied cover", () => {
  const leaver = censusOf("cli-001", S0).find((r) =>
    r.relation === "employee" && r.leftOn === null)!;
  const s1 = reduceBrokerGm(S0, leaveAction(c1, leaver, "2026-10-27",
    STAMP));
  const input = { name: "Dana Demo-Karam", relation: "employee" as const,
    gender: "female" as const, dob: "1992-03-04",
    emiratesId: "784-1992-1234567-1", emirate: "Dubai" as const,
    visaExpiry: "2027-06-01", joinedOn: "2026-10-27" };
  const s2 = reduceBrokerGm(s1, addAction(c1, input,
    s1.nextGmEndorsement, STAMP));

  it("counts waiting requests and keeps applied cover apart", () => {
    expect(pendingOf(s2, "cli-001")).toBe(2);
    const base = totalsOf(censusOf("cli-001", S0), TODAY);
    const applied = totalsOf(censusOf("cli-001", appliedOnly(s2)), TODAY);
    expect(applied).toEqual(base);
  });

  it("an applied change counts as cover", () => {
    const id = s2.gmEndorsements[0]!.id;
    let s3 = s2;
    for (let n = 0; n < 6; n++) {
      const e = s3.gmEndorsements.find((x) => x.id === id)!;
      const to = nextStatus(e.status, e.totalFils);
      if (to === null) break;
      s3 = reduceBrokerGm(s3, { type: "broker-gm-advance", id, to,
        step: STAMP });
    }
    expect(pendingOf(s3, "cli-001")).toBe(1);
    const a = totalsOf(censusOf("cli-001", appliedOnly(s3)), TODAY);
    expect(a.members).not.toBe(
      totalsOf(censusOf("cli-001", S0), TODAY).members);
  });
});
