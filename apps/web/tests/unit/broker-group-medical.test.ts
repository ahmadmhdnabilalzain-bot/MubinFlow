import { describe, expect, it } from "vitest";
import {
  censusOf, deadlinesOf, inCover, totalsOf,
} from "../../src/broker-group-medical/census";
import { fils } from "@payroll/engine";
import {
  daysLeft, termOf, vatOf, workOut,
} from "../../src/broker-group-medical/endorse";
import {
  addAction, leaveAction, uploadAction,
} from "../../src/broker-group-medical/build";
import { historyOf } from "../../src/broker-group-medical/history";
import {
  book, companyOf, groupCompanies,
} from "../../src/broker-group-medical/source";
import {
  BROKER_GM_INITIAL, nextStatus, reduceBrokerGm, type BrokerGmSlice,
  type GmStamp, type GmStatus,
} from "../../src/broker-group-medical/state";
import {
  isEmiratesId, readCensusCsv, SAMPLE_CSV,
} from "../../src/broker-group-medical/upload";
import { EN } from "../../src/broker-group-medical/words";
import { waitingFor, waitingOn } from "../../src/broker-group-medical/waiting";
import module from "../../src/broker-group-medical/module";
import { AREAS } from "../../src/broker-group-medical/areas";
import { mayOpen } from "../../src/broker-group-medical/seats";

const STAMP: GmStamp = { by: "emp-x", role: "gm", on: "2026-10-27" };
const S0: BrokerGmSlice = { ...BROKER_GM_INITIAL };
const TODAY = book().today;
const c1 = companyOf("cli-001")!;

describe("pro-rata premium (engine, whole fils)", () => {
  it("works a joiner: annual x days left / days in year, then VAT", () => {
    const f = workOut(fils(120000n), 100, 365);
    // 120000 x 100 / 365 = 32876.71 -> 32877 (half up); VAT 5% = 1643.85
    expect(f.proRataFils).toBe(32877n);
    expect(f.vatFils).toBe(1644n);
    expect(f.totalFils).toBe(34521n);
  });

  it("a leaver is the exact opposite credit of the same joiner", () => {
    const up = workOut(fils(120000n), 100, 365);
    const down = workOut(fils(-120000n), 100, 365);
    expect(down.proRataFils).toBe(-up.proRataFils);
    expect(down.vatFils).toBe(-up.vatFils);
    expect(down.totalFils).toBe(-up.totalFils);
    expect(vatOf(fils(-10000n))).toBe(-500n);
  });

  it("a full year costs the whole annual premium", () => {
    expect(workOut(fils(99900n), 365, 365).proRataFils).toBe(99900n);
  });

  it("counts both end days of the policy year", () => {
    expect(daysLeft("2026-12-11", "2026-12-11")).toBe(1);
    expect(termOf("2026-01-01", "2026-12-31")).toBe(365);
  });

  it("matches the pro-rata the data set holds for its additions", () => {
    const rows = historyOf("cli-001", S0).concat(
      groupCompanies().flatMap((g) => historyOf(g.client.id, S0)));
    const adds = rows.filter((r) => r.kind !== "deletion");
    expect(adds.length).toBeGreaterThan(3);
    for (const r of adds) {
      expect(workOut(r.annualFils, r.daysRemaining, r.termDays)
        .proRataFils, r.id).toBe(r.proRataFils);
    }
  });
});

describe("the census", () => {
  it("every company has members and totals that add up", () => {
    for (const g of groupCompanies()) {
      const rows = censusOf(g.client.id, S0);
      const t = totalsOf(rows, TODAY);
      expect(t.members, g.client.name).toBeGreaterThan(10);
      expect(t.employees + t.dependants).toBe(t.members);
      expect(rows.every((r) => r.ageBand.length > 0)).toBe(true);
    }
  });

  it("a leaver from the data set is out of cover", () => {
    const rows = censusOf("cli-001", S0);
    const left = rows.filter((r) => r.leftOn !== null);
    expect(left.length).toBeGreaterThan(0);
    expect(left.every((r) => !inCover(r, TODAY))).toBe(true);
  });
});

describe("a joiner and a leaver through the store", () => {
  const input = { name: "Dana Demo-Karam", relation: "employee" as const,
    gender: "female" as const, dob: "1992-03-04",
    emiratesId: "784-1992-1234567-1", emirate: "Dubai" as const,
    visaExpiry: "2027-06-01", joinedOn: "2026-11-01" };

  it("adds one member and one endorsement, worked from the plan", () => {
    const a = addAction(c1, input, S0.nextGmEndorsement, STAMP);
    const s1 = reduceBrokerGm(S0, a);
    expect(s1.gmAdded).toHaveLength(1);
    expect(s1.gmEndorsements[0]!.kind).toBe("addition");
    const f = workOut(a.member.annualPremiumFils,
      daysLeft(c1.policy.end, "2026-11-01"),
      termOf(c1.policy.start, c1.policy.end));
    expect(s1.gmEndorsements[0]!.totalFils).toBe(f.totalFils);
    const before = totalsOf(censusOf("cli-001", S0), "2026-11-02");
    const after = totalsOf(censusOf("cli-001", s1), "2026-11-02");
    expect(after.members).toBe(before.members + 1);
  });

  it("a newborn is named as one", () => {
    const a = addAction(c1, { ...input, relation: "child",
      dob: "2026-10-20", name: "Baby Demo" }, 1, STAMP);
    expect(a.endorsement.kind).toBe("newborn");
  });

  it("a leaver gives a credit and leaves the census", () => {
    const row = censusOf("cli-001", S0).find((r) => r.leftOn === null)!;
    const a = leaveAction(c1, row, "2026-11-10", STAMP);
    expect(a.endorsement.totalFils < 0n).toBe(true);
    const s1 = reduceBrokerGm(S0, a);
    const after = censusOf("cli-001", s1).find((r) => r.id === row.id)!;
    expect(after.leftOn).toBe("2026-11-10");
    expect(inCover(after, "2026-11-11")).toBe(false);
    // The same leaver twice is one endorsement.
    expect(reduceBrokerGm(s1, a).gmEndorsements).toHaveLength(1);
  });

  it("an undo marks the endorsement undone and restores the census", () => {
    const a = addAction(c1, input, 1, STAMP);
    const s1 = reduceBrokerGm(S0, a);
    const id = s1.gmEndorsements[0]!.id;
    const s2 = reduceBrokerGm(s1, { type: "broker-gm-undo", id });
    expect(s2.gmEndorsements[0]!.undone).toBe(true);
    expect(totalsOf(censusOf("cli-001", s2), "2026-11-02").members)
      .toBe(totalsOf(censusOf("cli-001", S0), "2026-11-02").members);
  });
});

describe("census upload", () => {
  const ids = new Set<string>();
  const read = (text: string) => readCensusCsv(text, TODAY,
    censusOf("cli-001", S0), c1.policy, ids);

  it("reads the sample and applies it as endorsements in one step", () => {
    const r = read(SAMPLE_CSV);
    expect(r.fatal).toBeNull();
    expect(r.problems).toEqual([]);
    expect(r.rows).toHaveLength(2);
    const a = uploadAction(c1, r, "sample.csv", 1, STAMP);
    const s1 = reduceBrokerGm(S0, a);
    expect(s1.gmAdded).toHaveLength(2);
    // The child depends on the employee added in the same file.
    expect(s1.gmAdded[1]!.dependantOfId).toBe(s1.gmAdded[0]!.id);
    expect(s1.gmEndorsements.every((e) => e.batchId === "bgm-up-001"))
      .toBe(true);
    const s2 = reduceBrokerGm(s1, { type: "broker-gm-upload-undo",
      id: "bgm-up-001" });
    expect(s2.gmEndorsements.every((e) => e.undone)).toBe(true);
  });

  it("names the row and the reason for every problem", () => {
    const bad = SAMPLE_CSV + "\nX,uncle,31/02/2000,x,123,soon,Ajman,Nobody," +
      "2027-01-01";
    const r = read(bad);
    expect(r.rows).toHaveLength(2);
    const text = r.problems.map((p) => `${p.row}: ${p.text}`).join("\n");
    expect(r.problems.every((p) => p.row === 3)).toBe(true);
    expect(text).toContain("uncle");
    expect(text).toContain("31/02/2000");
    expect(text).toContain("Emirates ID");
    expect(text).toContain("Ajman");
    expect(text).toContain("outside the policy year");
  });

  it("refuses a file with a missing column or no rows", () => {
    expect(read("name,relation\nA,employee").fatal)
      .toContain("The header is missing");
    expect(read("").fatal).toBe("The file is empty.");
    expect(read(SAMPLE_CSV.split("\n")[0]!).fatal)
      .toContain("no rows");
  });

  it("flags an Emirates ID already on the census or repeated", () => {
    const line = SAMPLE_CSV.split("\n")[1]!;
    const twice = read(`${SAMPLE_CSV.split("\n")[0]!}\n${line}\n${line}`);
    expect(twice.problems.map((p) => p.text).join(" "))
      .toContain("twice");
    const on = readCensusCsv(SAMPLE_CSV, TODAY, censusOf("cli-001", S0),
      c1.policy, new Set(["784-1990-1234567-1"]));
    expect(on.problems.length).toBeGreaterThan(0);
    expect(isEmiratesId("784-1990-1234567-1")).toBe(true);
    expect(isEmiratesId("784199012345671")).toBe(false);
  });
});

describe("dates to act on", () => {
  it("lists cover and visa dates within 60 days, soonest first", () => {
    const g = companyOf("cli-003")!; // cover ends in 15 days
    const rows = deadlinesOf(censusOf(g.client.id, S0), g.policy.end, TODAY);
    expect(rows.some((d) => d.kind === "cover")).toBe(true);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i]!.days).toBeGreaterThanOrEqual(rows[i - 1]!.days);
    }
    expect(rows.every((d) => d.days <= 60)).toBe(true);
    expect(rows.every((d) => ["Dubai", "Abu Dhabi", "Sharjah"]
      .includes(d.emirate))).toBe(true);
  });

  it("a company whose cover ends far away has no cover dates", () => {
    const g = companyOf("cli-005")!; // 200 days
    const rows = deadlinesOf(censusOf(g.client.id, S0), g.policy.end, TODAY);
    expect(rows.some((d) => d.kind === "cover")).toBe(false);
  });
});

describe("product language", () => {
  const all = JSON.stringify(EN);
  it("names no authority, fine, approval or compliance claim", () => {
    for (const bad of [/approved/i, /\bfines?\b/i, /\bDHA\b/, /\bDOH\b/,
      /complian/i, /certif/i, /guarantee/i]) {
      expect(all).not.toMatch(bad);
    }
  });
  it("says the connection is a demo", () => {
    expect(EN["demo"]).toContain("Demo");
  });
});

describe("who may open it", () => {
  it("is on for a broker only", () => {
    expect(module.sectors).toEqual(["broker"]);
  });
  it("the principal broker, manager and handlers; never HR or IT", () => {
    expect(mayOpen("gm")).toBe(true);
    expect(mayOpen("manager")).toBe(true);
    expect(mayOpen("employee")).toBe(true);
    expect(mayOpen("hr")).toBe(false);
    expect(mayOpen("it")).toBe(false);
    expect(AREAS[0]!.roles).toEqual(["gm", "manager", "employee"]);
  });
});

describe("the shared states of an endorsement (BROKER-STATES)", () => {
  const input = { name: "Dana Demo-Karam", relation: "employee" as const,
    gender: "female" as const, dob: "1992-03-04",
    emiratesId: "784-1992-1234567-1", emirate: "Dubai" as const,
    visaExpiry: "2027-06-01", joinedOn: "2026-11-01" };
  const step = (s: BrokerGmSlice, id: string, to: GmStatus) =>
    reduceBrokerGm(s, { type: "broker-gm-advance", id, to, step: STAMP });

  it("a joiner goes requested, sent, confirmed, invoiced, applied", () => {
    let s = reduceBrokerGm(S0, addAction(c1, input, 1, STAMP));
    const id = s.gmEndorsements[0]!.id;
    expect(s.gmEndorsements[0]!.status).toBe("requested");
    for (const to of ["sent-to-insurer", "confirmed", "invoiced",
      "applied"] as const) s = step(s, id, to);
    const e = s.gmEndorsements[0]!;
    expect(e.status).toBe("applied");
    expect(e.trail.map((t) => t.status)).toEqual(["requested",
      "sent-to-insurer", "confirmed", "invoiced", "applied"]);
  });

  it("a leaver ends credited, never invoiced", () => {
    const row = censusOf("cli-001", S0).find((r) => r.leftOn === null)!;
    let s = reduceBrokerGm(S0, leaveAction(c1, row, "2026-11-10", STAMP));
    const id = s.gmEndorsements[0]!.id;
    s = step(step(step(s, id, "sent-to-insurer"), id, "confirmed"), id,
      "credited");
    expect(s.gmEndorsements[0]!.status).toBe("credited");
    expect(nextStatus("confirmed", 100n as never)).toBe("invoiced");
  });

  it("a step cannot be skipped, and an applied one cannot be undone", () => {
    let s = reduceBrokerGm(S0, addAction(c1, input, 1, STAMP));
    const id = s.gmEndorsements[0]!.id;
    expect(step(s, id, "confirmed").gmEndorsements[0]!.status)
      .toBe("requested");
    for (const to of ["sent-to-insurer", "confirmed", "invoiced",
      "applied"] as const) s = step(s, id, to);
    s = reduceBrokerGm(s, { type: "broker-gm-undo", id });
    expect(s.gmEndorsements[0]!.undone).toBe(false);
  });

  it("says who acts next; the insurer's wait is never done", () => {
    let s = reduceBrokerGm(S0, addAction(c1, input, 1, STAMP));
    const id = s.gmEndorsements[0]!.id;
    expect(waitingFor(s, "handler")).toHaveLength(1);
    s = step(s, id, "sent-to-insurer");
    expect(waitingFor(s, "handler")).toHaveLength(0);
    expect(waitingFor(s, "insurer")).toHaveLength(1);
    expect(waitingOn("sent-to-insurer")).toBe("insurer");
    s = step(step(s, id, "confirmed"), id, "invoiced");
    s = step(s, id, "applied");
    expect(waitingOn("applied")).toBeNull();
    expect(waitingFor(s, "back-office")).toHaveLength(0);
  });

  it("the data set already uses the shared names", () => {
    const rows = historyOf("cli-001", S0).filter((r) =>
      r.source === "data");
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(["requested", "sent-to-insurer", "confirmed", "invoiced",
        "credited", "applied"]).toContain(r.status);
    }
  });
});
