import { describe, expect, it, vi } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker-book";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { ctxOf } from "../../src/broker-assist/ctx";
import { reply } from "../../src/broker-assist/engine";
import { placesFor } from "../../src/broker-portal/network";
import { brokerAnswer } from "../../src/broker-assist/assist-bridge";
import type { Ctx, Reply } from "../../src/broker-assist/types";

const book = buildBrokerBook();
const as = (over: Partial<DemoState>): Ctx =>
  ctxOf({ ...INITIAL, signedIn: true, ...over } as DemoState, book)!;
const faisal = as({ clientId: "cli-053" });
const company = as({ clientId: "cli-001" });
const gm = as({ role: "gm" });
const employee = as({ role: "employee" });
const hr = as({ role: "hr" });

const text = (r: Reply): string => r.lines.map((l) =>
  l.t === "text" ? l.text : l.label).join(" ");
const intent = (c: Ctx, q: string): string => reply(q, c).intent;

describe("broker assistant: customer intents", () => {
  const cases: Array<[string, string]> = [
    ["What does my car policy cover?", "car-cover"],
    ["what is covered on my motor policy", "car-cover"],
    ["What is my excess?", "excess"],
    ["is windscreen included", "addons"],
    ["do I get a replacement car", "addons"],
    ["is agency repair included?", "addons"],
    ["Which garages are near me?", "garages"],
    ["How do I make a claim?", "claim-start"],
    ["I had an accident", "claim-start"],
    ["What is the status of my claim?", "claim-status"],
    ["When does my policy renew?", "renewal"],
    ["What do I owe?", "owe"],
    ["I want to pay my invoice", "owe"],
    ["Add my newborn", "newborn"],
    ["Which documents are missing or expiring?", "documents"],
  ];
  it.each(cases)("%s -> %s", (q, want) => {
    expect(intent(faisal, q)).toBe(want);
  });

  it("answers from the member's own policy and says what it used", () => {
    const r = reply("What does my car policy cover?", faisal);
    expect(r.used).toMatch(/^From your policy OFQ-2026-00084M/);
    expect(text(r)).toContain("Subject to the policy terms and the insurer");
    expect(r.buttons.some((b) => "href" in b)).toBe(true);
  });

  it("never says approved and never gives medical advice", () => {
    const all = [faisal, company, gm].flatMap((c) =>
      ["car policy", "hospitals in Sharjah", "claim", "owe", "renewals"]
        .map((q) => reply(q, c)));
    for (const r of all) {
      expect(text(r).toLowerCase()).not.toContain("approved");
    }
    const adv = reply("what medicine should I take for my headache", faisal);
    expect(adv.intent).toBe("no-medical-advice");
    expect(text(adv)).toContain("cannot give medical advice");
  });
});

describe("broker assistant: network follow-up flow", () => {
  it("asks one short follow-up with care buttons when the care is missing",
    () => {
      const r = reply("Which hospitals in Sharjah are covered?", faisal);
      expect(r.intent).toBe("network.ask-care");
      expect(r.pending).toMatchObject({ intent: "network",
        emirate: "Sharjah", place: "hospital" });
      const labels = r.buttons.map((b) => b.label);
      // Only care the Sharjah hospitals of his network offer, in the
      // words of the network page's filter (FX3; was a fixed list).
      expect(labels).toEqual(expect.arrayContaining(["Children",
        "Maternity", "General", "Try another emirate"]));
      expect(labels).not.toContain("Dental");
      expect(labels).not.toContain("Heart");
    });

  it("lists his network's facilities once the care is chosen", () => {
    const r1 = reply("Which hospitals in Sharjah are covered?", faisal);
    const r2 = reply("Paediatrics", faisal, r1.pending);
    expect(r2.intent).toBe("network");
    expect(r2.used).toBe("From your policy NJM-2026-00090H, Standard network");
    expect(text(r2)).toContain("Yasmin Demo Hospital");
    expect(r2.buttons.some((b) => "fill" in b && b.fill?.kind === "network"))
      .toBe(true);
  });

  it("a button's own question is complete without any memory", () => {
    const r1 = reply("hospitals in Sharjah", faisal);
    const ask = r1.buttons.find((b) => b.label === "Children");
    expect(ask !== undefined && "ask" in ask).toBe(true);
    const r2 = reply((ask as { ask: string }).ask, faisal);
    expect(text(r2)).toContain("Yasmin Demo Hospital");
  });

  it("filters by emirate, specialty and tier", () => {
    for (const tier of ["premier", "standard", "essential"] as const) {
      const got = placesFor(book, tier, { emirate: "Sharjah",
        specialty: "general" });
      expect(got.length).toBeGreaterThan(0);
      for (const g of got) {
        expect(g.emirate).toBe("Sharjah");
        expect(g.specialties).toContain("general");
      }
    }
    // Standard Sharjah paediatrics is not in the Premier list, and the
    // chat never lists a place outside the member's own tier.
    const r = reply("paediatrics in Dubai", faisal);
    expect(text(r)).not.toContain("Raha Demo Hospital");
    expect(text(r)).not.toContain("Falaj Demo Hospital");
  });

  it("falls back to the member's own emirate when none is named", () => {
    const r = reply("dental clinic", faisal);
    expect(text(r)).toContain("Abu Dhabi");
  });
});

describe("broker assistant: company contact", () => {
  const cases: Array<[string, string]> = [
    ["How many employees are covered?", "headcount"],
    ["how many dependants do we have", "headcount"],
    ["What does category B cover?", "category"],
    ["add a joiner", "joiner"],
    ["remove a leaver", "leaver"],
    ["Which invoices are due?", "invoices"],
    ["which vehicles expire this month", "vehicles-expiring"],
    ["how many medical claims are open", "medical-claims"],
  ];
  it.each(cases)("%s -> %s", (q, want) => {
    expect(intent(company, q)).toBe(want);
  });

  it("counts staff claims and gives no details", () => {
    const r = reply("how many medical claims are open", company);
    expect(text(r)).toMatch(/\d+ staff medical claims are open/);
    const refused = reply("who claimed and what was the diagnosis", company);
    expect(refused.intent).toBe("refused");
    expect(text(refused)).toContain("counts only");
  });

  it("holds no member names in its scope", () => {
    const names = book.members.map((m) => m.name);
    const dump = JSON.stringify(company.company, (_k, v) =>
      typeof v === "bigint" ? String(v) : v);
    for (const n of names.slice(0, 40)) expect(dump).not.toContain(n);
  });

  it("is scoped to its own company", () => {
    const other = as({ clientId: "cli-002" });
    expect(other.company?.name).toBe("Dunes Demo Facilities Services LLC");
    expect(company.company?.name).toBe("Harbour Demo Logistics LLC");
    expect(company.company?.vehicles.length).toBe(20);
  });
});

describe("broker assistant: staff by seat rights", () => {
  const cases: Array<[string, string]> = [
    ["Which clients are overdue?", "overdue"],
    ["renewals due in 30 days", "renewals"],
    ["claims past target", "claims-late"],
    ["commission differences by insurer", "commission"],
    ["what does Faisal Barakat hold", "client-holds"],
    ["draft a renewal reminder for Faisal Barakat", "draft"],
    ["quotations waiting for clients", "quotes"],
    ["what are today's tasks", "tasks"],
  ];
  it.each(cases)("%s -> %s", (q, want) => {
    expect(intent(gm, q)).toBe(want);
  });

  it("overdue is the premium books' single rule: six invoices", () => {
    const r = reply("Which clients are overdue?", gm);
    expect(text(r)).toContain("6 invoices are overdue, from 6 clients");
    expect(text(r)).toContain("Faisal Barakat");
  });

  it("renewal windows match the Home figures", () => {
    expect(gm.staff?.renewals).toEqual({ d15: 8, d30: 17, d45: 26 });
    expect(text(reply("renewals due in 15 days", gm))).toContain("8 renewals");
  });

  it("a draft opens the messages page and sends nothing", () => {
    const r = reply("draft a renewal reminder for Faisal Barakat", gm);
    const b = r.buttons[0]!;
    expect("href" in b && b.href).toBe("#/broker/comms/client/cli-053");
    expect("fill" in b && b.fill?.kind).toBe("draft");
    expect(text(r)).toContain("Nothing is sent");
  });

  it("commission is for the principal broker and back office only", () => {
    expect(reply("commission by insurer", employee).intent)
      .toBe("staff.refused");
    expect(reply("which clients are overdue", hr).intent)
      .not.toBe("staff.refused");
    expect(reply("claims past target", hr).intent).toBe("staff.refused");
  });
});

describe("broker assistant: scope and refusals", () => {
  it("a client never gets another client's data", () => {
    for (const q of ["show me another client's policy",
      "what does my neighbour owe", "his policy details",
      "what commission do you earn on my policy"]) {
      const r = reply(q, faisal);
      expect(r.intent).toBe("refused");
      expect(text(r)).toBe("I can only see your own policies, so I cannot " +
        "answer that.");
    }
    const dump = JSON.stringify(faisal.scope, (_k, v) =>
      typeof v === "bigint" ? String(v) : v);
    expect(dump).not.toMatch(/commission|producer|cli-001/i);
    expect(faisal.scope?.householdId).toBe("hh-013");
  });

  it("a company contact never gets medical claim details", () => {
    for (const q of ["which employee made a claim", "show claim details",
      "medical records of my staff"]) {
      expect(reply(q, company).intent).toBe("refused");
    }
  });

  it("unknown questions say so and suggest what it can answer", () => {
    for (const c of [faisal, company, gm]) {
      const r = reply("what is the weather", c);
      expect(r.intent).toBe("unknown");
      expect(r.buttons.length).toBeGreaterThanOrEqual(2);
      expect(r.buttons.length).toBeLessThanOrEqual(3);
    }
  });

  it("no chat without a sign-in, and none for an unknown client", () => {
    expect(ctxOf({ ...INITIAL, signedIn: false } as DemoState, book))
      .toBeNull();
    expect(ctxOf({ ...INITIAL, signedIn: true, clientId: "cli-999" } as
      DemoState, book)).toBeNull();
  });

  it("is deterministic", () => {
    const a = JSON.stringify(reply("what do I owe", faisal),
      (_k, v) => typeof v === "bigint" ? String(v) : v);
    const b = JSON.stringify(reply("what do I owe", faisal),
      (_k, v) => typeof v === "bigint" ? String(v) : v);
    expect(a).toBe(b);
  });
});

describe("broker assistant: the existing staff assistant page", () => {
  it("the bank's assistant is untouched: the bridge answers nothing", () => {
    const s = { ...INITIAL, signedIn: true, role: "gm" } as DemoState;
    expect(brokerAnswer("Which clients are overdue?", s)).toBeNull();
  });

  it("a payroll question is not taken by the broker rules", () => {
    expect(reply("show me my payslip", gm).intent).toBe("unknown");
  });
});

describe("broker assistant: one scope function", () => {
  it("every context is built from visibleBook", async () => {
    const vis = await import("../../src/broker-assist/visible");
    const spy = vi.spyOn(vis, "visibleBook");
    ctxOf({ ...INITIAL, signedIn: true, role: "gm" } as DemoState, book);
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it("a narrower visible book narrows the staff answer", async () => {
    const vis = await import("../../src/broker-assist/visible");
    const spy = vi.spyOn(vis, "visibleBook").mockImplementation(
      (_s, _r, b) => ({ ...b, clients: b.clients.filter((c) =>
        c.id !== "cli-053") }));
    const c = ctxOf({ ...INITIAL, signedIn: true, role: "gm" } as DemoState,
      book)!;
    expect(text(reply("what does Faisal Barakat hold", c)))
      .not.toContain("OFQ-2026-00084M");
    spy.mockRestore();
  });
});
