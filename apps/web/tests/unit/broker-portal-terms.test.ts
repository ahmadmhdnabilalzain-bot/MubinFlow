import { describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import {
  ASK_HANDLER, TERMS_DEMO_LINE, termsText,
} from "../../src/broker-portal/cover";
import {
  DEMO_HOUSEHOLD_ID, openClaims, scopeFor, withStoryClaims,
} from "../../src/broker-portal/scope";

const book = buildBrokerBook();
const demo = scopeFor(book, DEMO_HOUSEHOLD_ID)!;
const HEADINGS = ["What is covered", "What you pay",
  "If something happens", "Not covered"];
const words = (p: Parameters<typeof termsText>[1]): string =>
  termsText(book, p).flatMap((s) => s.lines.map((l) => l.text)).join("\n");

describe("terms text from the policy's own terms", () => {
  it("motor: four headings, each with lines, from the book", () => {
    const p = demo.policies.find((x) => x.kind === "motor_comprehensive")!;
    const t = book.motorTerms.find((x) => x.policyId === p.id)!;
    const out = termsText(book, p);
    expect(out.map((s) => s.heading)).toEqual(HEADINGS);
    for (const s of out) expect(s.lines.length).toBeGreaterThan(0);
    const text = words(p);
    expect(text).toMatch(t.repairType === "agency" ? /agency repair/
      : /network garages/);
    expect(text).toContain(t.replacementCar ? "Replacement car: included"
      : "Replacement car: not included");
    expect(text).toContain(t.roadsideHelp ? "Roadside help: included"
      : "Roadside help: not included");
    expect(text).toMatch(/Cash settlement/);
    expect(text).toMatch(/deduction for age/);
    const pays = out[1]!.lines.find((l) => l.money !== undefined)!;
    expect(pays.money).toBe(t.excessFils);
    expect(pays.text).toContain("{money}");
  });

  it("motor without terms in the book says ask, never invents", () => {
    const p = demo.policies.find((x) => x.line === "motor")!;
    const bare = { ...book, motorTerms: [] };
    const text = termsText(bare, p).flatMap((s) => s.lines)
      .map((l) => l.text).join("\n");
    expect(text).toContain(ASK_HANDLER);
    expect(text).not.toMatch(/Replacement car: included/);
  });

  it("medical: plan limit, network, co-pay and exclusions line", () => {
    const p = demo.policies.find((x) => x.line === "medical")!;
    const m = book.rating.medical.find((x) => x.id === p.medicalPlanId)!;
    const out = termsText(book, p);
    expect(out.map((s) => s.heading)).toEqual(HEADINGS);
    const text = words(p);
    expect(text).toContain(`Co-pay on outpatient visits: ${m.coPayPct}%`);
    expect(text).toMatch(/network/i);
    expect(text).toMatch(/Waiting periods/);
    expect(text).toMatch(/insurer's agreement first/);
    expect(text).toContain(`exclusions: ${ASK_HANDLER}`);
    expect(out[0]!.lines[0]!.money).toBe(m.annualLimitFils);
  });

  it("claims no promises and states the demo line", () => {
    expect(TERMS_DEMO_LINE).toBe("Demo: sample terms, fictional; the policy "
      + "wording from the insurer is what counts.");
    for (const p of demo.policies) {
      expect(words(p)).not.toMatch(
        /approved|guarantee|always covered|we will pay/i);
    }
  });
});

describe("a claim the client just started", () => {
  it("counts as open, with no amount yet", () => {
    const p = demo.policies.find((x) => x.line === "motor")!;
    const before = openClaims(demo).length;
    const sc = withStoryClaims(demo, { c1: { id: "c1", claimNo: "CLM-X",
      policyId: p.id, submittedOn: demo.today, route: null,
      account: null } } as never);
    expect(openClaims(sc).length).toBe(before + 1);
    expect(sc.claims[0]!.claimedFils).toBe(0n);
  });
});
