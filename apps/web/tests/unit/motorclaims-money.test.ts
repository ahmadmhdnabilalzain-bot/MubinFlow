import { describe, expect, it } from "vitest";
import { fils, parseAed } from "@payroll/engine";
import {
  MotorClaimError, blockers, canSubmit, checklist, depreciationRateBps,
  dueAt, eligibility, followUpText, isOverdue, matchReply, payout,
  targetHours, totalLossBlockers, totalLossChecklist, unusedPremium,
  type DocKey,
} from "../../src/motorclaims";
import { TERMS, withTerms } from "./motorclaims-fixtures";

const ALL: DocKey[] = ["police-report", "tax-invoices", "proof-of-payment",
  "before-photos", "after-photos", "iban-certificate"];
const docs = (keys: DocKey[]) =>
  Object.fromEntries(keys.map((k) => [k, true]));

describe("eligibility", () => {
  it("refuses when cash settlement is not allowed", () => {
    const e = eligibility(withTerms({ cashSettlementAllowed: false }), true);
    expect(e.eligible).toBe(false);
    expect(e.reason).toContain("cash settlement");
  });
  it("refuses when agreement was needed first and missing", () => {
    const e = eligibility(TERMS, false);
    expect(e.eligible).toBe(false);
    expect(e.reason).toContain("agreement");
  });
  it("accepts with agreement, or when none is needed", () => {
    expect(eligibility(TERMS, true).eligible).toBe(true);
    const t = withTerms({ insurerAgreementNeededFirst: false });
    expect(eligibility(t, false).eligible).toBe(true);
  });
});

describe("reimbursement checklist", () => {
  it("lists the six documents and blocks when empty", () => {
    expect(checklist({}).map((i) => i.key)).toEqual(ALL);
    expect(blockers({})).toHaveLength(6);
    expect(canSubmit({})).toBe(false);
  });
  it("names what still blocks", () => {
    const b = blockers(docs(["police-report", "tax-invoices"]));
    expect(b.map((i) => i.key)).toEqual(ALL.slice(2));
  });
  it("treats false as absent; submits when all are in", () => {
    expect(canSubmit({ ...docs(ALL), "iban-certificate": false }))
      .toBe(false);
    expect(canSubmit(docs(ALL))).toBe(true);
  });
  it("ignores total loss documents", () => {
    expect(canSubmit({ ...docs(ALL), "spare-keys": false })).toBe(true);
  });
});

describe("depreciationRateBps", () => {
  const t = TERMS.depreciation; // unsorted on purpose
  it("picks the highest band at or below the age", () => {
    expect(depreciationRateBps(t, 0)).toBe(1000);
    expect(depreciationRateBps(t, 2)).toBe(1000);
    expect(depreciationRateBps(t, 3)).toBe(2000);
    expect(depreciationRateBps(t, 5)).toBe(2000);
    expect(depreciationRateBps(t, 6)).toBe(3000);
    expect(depreciationRateBps(t, 40)).toBe(3000);
  });
  it("is 0 for an empty table or age below every band", () => {
    expect(depreciationRateBps([], 4)).toBe(0);
    expect(depreciationRateBps([{ fromAgeYears: 2, rateBps: 500 }], 1))
      .toBe(0);
  });
  it("rejects an impossible rate", () => {
    expect(() => depreciationRateBps(
      [{ fromAgeYears: 0, rateBps: 10001 }], 1)).toThrow(MotorClaimError);
    expect(() => depreciationRateBps(
      [{ fromAgeYears: 0, rateBps: -1 }], 1)).toThrow(MotorClaimError);
  });
});

describe("payout", () => {
  it("shows every step: value, depreciation, excess, payout", () => {
    const p = payout(TERMS, 4); // 20% of 100,000 = 20,000; excess 500
    expect(p.depreciationRateBps).toBe(2000);
    expect(p.steps.map((s) => s.key)).toEqual(
      ["insured-value", "depreciation", "excess", "payout"]);
    expect(p.steps.map((s) => s.amount)).toEqual([
      parseAed("100000"), fils(-parseAed("20000")),
      fils(-parseAed("500")), parseAed("79500")]);
    expect(p.payout).toBe(parseAed("79500"));
    expect(p.floored).toBe(false);
    expect(p.steps[1]?.label).toContain("20%");
  });
  it("steps add up to the payout", () => {
    const p = payout(TERMS, 7);
    const sum = p.steps.slice(0, 3).reduce((a, s) => a + s.amount, 0n);
    expect(fils(sum)).toBe(p.payout);
  });
  it("rounds depreciation half up to the nearest fils", () => {
    // 1,000.05 AED = 100,005 fils; 12.5% = 12,500.625 -> 12,501
    const t = withTerms({
      insuredValue: fils(100005n), excess: fils(0n),
      depreciation: [{ fromAgeYears: 0, rateBps: 1250 }],
    });
    const p = payout(t, 1);
    expect(p.steps[1]?.amount).toBe(fils(-12501n));
    expect(p.payout).toBe(fils(100005n - 12501n));
    expect(p.roundingNote).toContain("half up");
  });
  it("rounds exactly half up, not down", () => {
    // 1 fils * 50% = 0.5 -> 1
    const t = withTerms({
      insuredValue: fils(1n), excess: fils(0n),
      depreciation: [{ fromAgeYears: 0, rateBps: 5000 }],
    });
    expect(payout(t, 0).steps[1]?.amount).toBe(fils(-1n));
  });
  it("never goes below zero and says so", () => {
    const t = withTerms({ excess: parseAed("95000") });
    const p = payout(t, 4); // 100,000 - 20,000 - 95,000 < 0
    expect(p.payout).toBe(fils(0n));
    expect(p.floored).toBe(true);
    expect(p.steps[3]?.amount).toBe(fils(0n));
  });
  it("is exactly zero without flooring when it lands on zero", () => {
    const t = withTerms({ excess: parseAed("80000") });
    const p = payout(t, 4);
    expect(p.payout).toBe(fils(0n));
    expect(p.floored).toBe(false);
  });
  it("handles 100% depreciation and no table", () => {
    const full = withTerms({
      depreciation: [{ fromAgeYears: 0, rateBps: 10000 }],
      excess: fils(0n),
    });
    expect(payout(full, 1).payout).toBe(fils(0n));
    const none = withTerms({ depreciation: [], excess: fils(0n) });
    expect(payout(none, 1).payout).toBe(parseAed("100000"));
  });
  it("guards bad age and negative amounts", () => {
    for (const age of [-1, 1.5, Number.NaN]) {
      expect(() => payout(TERMS, age)).toThrow(MotorClaimError);
    }
    expect(() => payout(withTerms({ excess: fils(-1n) }), 1))
      .toThrow(MotorClaimError);
    expect(() => payout(withTerms({ insuredValue: fils(-1n) }), 1))
      .toThrow(MotorClaimError);
  });
});

describe("unusedPremium", () => {
  // 2026 has 365 days; premium 3,650.00 = 10.00 a day.
  it("counts the settlement day as used", () => {
    const u = unusedPremium(TERMS, "2026-01-01");
    expect(u).toMatchObject({ totalDays: 365, usedDays: 1, unusedDays: 364 });
    expect(u.amount).toBe(parseAed("3640"));
  });
  it("is the whole premium before the start", () => {
    const u = unusedPremium(TERMS, "2025-06-01");
    expect(u.usedDays).toBe(0);
    expect(u.amount).toBe(TERMS.premium);
  });
  it("is zero on the last day and after the end", () => {
    expect(unusedPremium(TERMS, "2026-12-31").amount).toBe(fils(0n));
    const after = unusedPremium(TERMS, "2027-03-01");
    expect(after.unusedDays).toBe(0);
    expect(after.usedDays).toBe(365);
  });
  it("rounds half up to the nearest fils", () => {
    // 1 fils over 2 days, 1 unused: 0.5 -> 1
    const t = withTerms({
      premium: fils(1n), startDate: "2026-01-01", endDate: "2026-01-02",
    });
    expect(unusedPremium(t, "2026-01-01").amount).toBe(fils(1n));
    // 100 fils over 3 days, 1 unused: 33.33 -> 33; 2 unused: 66.67 -> 67
    const t3 = withTerms({
      premium: fils(100n), startDate: "2026-01-01", endDate: "2026-01-03",
    });
    expect(unusedPremium(t3, "2026-01-02").amount).toBe(fils(33n));
    expect(unusedPremium(t3, "2026-01-01").amount).toBe(fils(67n));
    expect(unusedPremium(t3, "2026-01-01").roundingNote)
      .toContain("half up");
  });
  it("handles a leap year", () => {
    const t = withTerms({ startDate: "2028-01-01", endDate: "2028-12-31" });
    expect(unusedPremium(t, "2028-06-30").totalDays).toBe(366);
  });
  it("guards a bad date and a reversed policy", () => {
    expect(() => unusedPremium(TERMS, "10/06/2026")).toThrow();
    expect(() => unusedPremium(
      withTerms({ startDate: "2026-02-01", endDate: "2026-01-01" }),
      "2026-01-15")).toThrow(MotorClaimError);
  });
});

describe("total loss checklist", () => {
  it("includes the finance letter only when financed", () => {
    expect(totalLossChecklist(true, {}).map((i) => i.key)).toEqual(
      ["finance-clearance", "cancellation-or-transfer", "spare-keys"]);
    expect(totalLossChecklist(false, {}).map((i) => i.key)).toEqual(
      ["cancellation-or-transfer", "spare-keys"]);
  });
  it("lists blockers and clears when all are in", () => {
    expect(totalLossBlockers(true, { "spare-keys": true })).toHaveLength(2);
    const all = docs(["finance-clearance", "cancellation-or-transfer",
      "spare-keys"]);
    expect(totalLossBlockers(true, all)).toEqual([]);
    expect(totalLossBlockers(false, { "spare-keys": true,
      "cancellation-or-transfer": true })).toEqual([]);
  });
});

describe("timers", () => {
  const H = 3_600_000;
  it("reads the target for each step", () => {
    const t = { hoursToRegister: 24, hoursToIssueRepairOrder: 48 };
    expect(targetHours(t, "register")).toBe(24);
    expect(targetHours(t, "repair-order")).toBe(48);
  });
  it("computes the due time", () => {
    expect(dueAt(1000, 24)).toBe(1000 + 24 * H);
    expect(dueAt(0, 0)).toBe(0);
    expect(dueAt(0, 0.5)).toBe(H / 2);
  });
  it("is overdue only strictly after the due time", () => {
    const start = 5 * H;
    const due = dueAt(start, 24);
    expect(isOverdue(start, 24, due - 1)).toBe(false);
    expect(isOverdue(start, 24, due)).toBe(false);
    expect(isOverdue(start, 24, due + 1)).toBe(true);
  });
  it("guards non-finite and negative input", () => {
    expect(() => dueAt(Number.NaN, 1)).toThrow(MotorClaimError);
    expect(() => dueAt(0, -1)).toThrow(MotorClaimError);
    expect(() => dueAt(0, Infinity)).toThrow(MotorClaimError);
    expect(() => isOverdue(0, 1, Number.NaN)).toThrow(MotorClaimError);
  });
  it("writes a short polite follow-up for each step", () => {
    const a = followUpText("Najma Demo Insurance", "CLM-100", "register");
    const b = followUpText("Najma Demo Insurance", "CLM-100",
      "repair-order");
    expect(a).toContain("Najma Demo Insurance");
    expect(a).toContain("CLM-100");
    expect(a).toContain("registering");
    expect(b).toContain("repair order");
    expect(a.length).toBeLessThan(200);
    expect(a.toLowerCase()).not.toContain("approved");
  });
});

describe("matchReply", () => {
  const refs = ["CLM-1", "CLM-10", "ABC-2026-0042"];
  const msg = (subject: string, body = "") =>
    ({ from: "x@y", subject, body, receivedAt: 0 });
  it("finds a reference in the subject", () => {
    expect(matchReply(msg("Re: claim CLM-10 update"), refs))
      .toEqual({ matched: true, ref: "CLM-10", where: "subject" });
  });
  it("falls back to the body", () => {
    expect(matchReply(msg("Update", "see ABC-2026-0042."), refs))
      .toEqual({ matched: true, ref: "ABC-2026-0042", where: "body" });
  });
  it("ignores case", () => {
    expect(matchReply(msg("re clm-1"), refs))
      .toMatchObject({ matched: true, ref: "CLM-1" });
  });
  it("does not match a reference inside a longer one", () => {
    expect(matchReply(msg("CLM-100 and XCLM-1"), refs))
      .toEqual({ matched: false, reason: "none" });
    expect(matchReply(msg("CLM-10"), refs))
      .toMatchObject({ ref: "CLM-10" });
  });
  it("prefers the subject over the body", () => {
    expect(matchReply(msg("CLM-1", "CLM-10"), refs))
      .toMatchObject({ ref: "CLM-1", where: "subject" });
  });
  it("is unmatched when several different references appear", () => {
    expect(matchReply(msg("CLM-1 and CLM-10"), refs))
      .toEqual({ matched: false, reason: "several" });
  });
  it("counts a repeated reference once", () => {
    expect(matchReply(msg("CLM-1 CLM-1"), refs))
      .toMatchObject({ matched: true, ref: "CLM-1" });
  });
  it("is unmatched for unknown references or none open", () => {
    expect(matchReply(msg("CLM-99"), refs))
      .toEqual({ matched: false, reason: "none" });
    expect(matchReply(msg("CLM-1"), []))
      .toEqual({ matched: false, reason: "none" });
    expect(matchReply(msg("CLM-1"), ["", "  "]))
      .toEqual({ matched: false, reason: "none" });
  });
  it("treats regex characters in a reference literally", () => {
    expect(matchReply(msg("ref A+B.1"), ["A+B.1"]))
      .toMatchObject({ matched: true });
    expect(matchReply(msg("ref AxB.1"), ["A+B.1"]))
      .toMatchObject({ matched: false });
  });
});
