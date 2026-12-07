import { describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { benefitRows, termsText } from "../../src/broker-portal/cover";
import {
  docFileName, receiptDoc, sampleDoc,
} from "../../src/broker-portal/docs";
import { scopeFor } from "../../src/broker-portal/scope";
import {
  ACTIONS, NETWORK_HREF,
} from "../../src/broker-portal/pages/quickWords";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { pdfText } from "../helpers/pdf-text";

/**
 * FX4: the customer app's walk fixes (AW11 findings 2, 11, 14, 17, 19).
 * The pages themselves are checked in e2e/broker-fx4.spec.ts.
 */
const book = buildBrokerBook();
const FAISAL = "cli-053";
const hh = book.households.find((h) => h.headId === FAISAL)!;
const sc = scopeFor(book, hh.id)!;
const text = (doc: Parameters<typeof buildPdfBytes>[0]): string =>
  pdfText(buildPdfBytes(doc)).join("\n");
const ISO = /\d{4}-\d{2}-\d{2}/;
const motor = sc.policies.find((p) => p.kind === "motor_comprehensive")!;

describe("home quick actions", () => {
  it("the network tile opens My cover's network section", () => {
    const a = ACTIONS.find((x) => x.id === "network")!;
    expect(a.href).toBe(NETWORK_HREF);
    expect(NETWORK_HREF).toBe("#/client/cover/network");
  });
  it("the assistant tile opens the assistant in place", () => {
    const a = ACTIONS.find((x) => x.id === "assistant")!;
    expect(a.opensAssistant).toBe(true);
  });
});

describe("the excess reads as one rule", () => {
  it("is called Excess, with the rule from the same terms beside it", () => {
    const row = benefitRows(book, motor).find((r) => r.label === "Excess")!;
    expect(row.money).toBeGreaterThan(0n);
    const t = book.motorTerms.find((x) => x.policyId === motor.id)!;
    expect(row.note).toBe(t.excessAppliesWhen === "always"
      ? "The excess applies on every claim."
      : "The excess applies only when you are at fault.");
    const pays = termsText(book, motor).find((s) =>
      s.heading === "What you pay")!.lines.map((l) => l.text);
    expect(pays).toContain(row.note);
    expect(pays.join(" ")).not.toMatch(/on each claim/);
  });
  it("writes GCC in capitals in the add-on sentence", () => {
    const all = sc.policies.filter((p) => p.line === "motor").flatMap((p) =>
      termsText(book, p)).flatMap((s) => s.lines).map((l) => l.text);
    expect(all.join(" ")).not.toMatch(/gcc cover/);
  });
});

describe("the downloaded papers", () => {
  const doc = (kind: string) =>
    sc.documents.find((d) => d.kind === kind && d.policyId === motor.id)!;
  it("the certificate has plain dates, the vehicle and no policy id", () => {
    const d = doc("certificate");
    const out = text(sampleDoc(d, sc));
    expect(out).not.toMatch(ISO);
    expect(out).toMatch(/\d{1,2} [A-Z][a-z]+ \d{4}/);
    expect(out).toContain("SAMPLE");
    expect(out).not.toMatch(/POL-\d/i);
    const v = motor.vehicles[0]!;
    for (const w of [...v.label.split(" "), v.plate, "Insured", "value"]) {
      expect(out).toContain(w);
    }
    expect(docFileName(d, sc)).not.toMatch(/pol-\d/i);
    expect(docFileName(d, sc)).toMatch(/\.sample\.pdf$/);
  });
  it("the schedule says Policy schedule, never DOCUMENT", () => {
    const out = text(sampleDoc(doc("policy_schedule"), sc));
    expect(out).toContain("Policy schedule");
    expect(out).not.toContain("DOCUMENT");
    expect(out).not.toMatch(ISO);
    expect(docFileName(doc("policy_schedule"), sc)).not.toMatch(/pol-\d/i);
  });
  it("the receipt has a plain paid-on date", () => {
    const p = sc.payments[0];
    if (p === undefined) return;
    expect(text(receiptDoc(p, sc))).not.toMatch(ISO);
  });
  it("every paper names its holder", () => {
    for (const d of sc.documents) expect(d.holder).not.toBe("");
    const ids = sc.documents.filter((d) => d.kind === "emirates_id");
    expect(new Set(ids.map((d) => d.holder)).size).toBe(ids.length);
  });
});

describe("the sample message threads", () => {
  const home = (id: string): string =>
    book.clients.find((c) => c.id === id)?.householdId ?? id;
  /** A household reads one thread: its members' messages together. */
  const mine = (id: string) => book.messages.filter((m) =>
    home(m.clientId) === home(id));
  it("tell one story: one welcome, replies that fit, no blank calls", () => {
    const ids = [...new Set(book.messages.map((m) => home(m.clientId)))];
    for (const id of ids) {
      const chat = mine(id).filter((m) => m.event === undefined);
      const welcomes = chat.filter((m) =>
        /Welcome/.test(m.body) || m.subject === "Welcome");
      expect(welcomes.length, id).toBeLessThanOrEqual(1);
      for (const m of chat) expect(m.body.trim(), id).not.toBe("");
      expect(chat.map((m) => m.body).join(" ")).not.toMatch(
        /I will pay today|renews soon/);
      for (let i = 1; i < chat.length; i++) {
        expect(chat[i]!.direction, id).not.toBe(chat[i - 1]!.direction);
      }
    }
  });
  it("starts with the handler's welcome", () => {
    const first = mine(FAISAL).find((m) => m.event === undefined)!;
    expect(first.direction).toBe("out");
    expect(first.body + (first.subject ?? "")).toMatch(/Welcome/);
  });
});
