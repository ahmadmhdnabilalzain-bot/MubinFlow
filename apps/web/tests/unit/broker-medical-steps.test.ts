import { describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { CLIENT_WORD, STAFF_WORD } from "../../src/broker-claim-words";
import { CLAIM_STATUS } from "../../src/broker-portal/words";
import { STATE_WORD } from "../../src/broker-motorclaims/source";
import { medAudit } from "../../src/broker-medical-claims/audit";
import { medicalClaimRows } from "../../src/broker-medical-claims/source";
import {
  actorOf, claimsWithSteps, MED_INITIAL, movesFrom, reduceMed, withSteps,
  type MedStatus, type MedStep,
} from "../../src/broker-medical-claims/state";
import { STATUS_WORD } from "../../src/broker-medical-claims/words";
import { EN as DESK } from "../../src/broker-claimdesk/words";

/** The medical claim story: steps, one source of status, one word. */
const book = buildBrokerBook();
const med = book.claims.filter((c) => c.kind !== "motor");
const step = (from: MedStatus, status: MedStatus, at: string): MedStep =>
  ({ from, status, by: "Test", role: "employee", at, note: "n" });

describe("moves out of each state (BROKER-STATES)", () => {
  it("walks submitted to closed through the administrator", () => {
    const to = (s: MedStatus, k: "medical_reimbursement" | "pre_auth") =>
      movesFrom(s, k).map((m) => m.to);
    expect(to("submitted", "pre_auth")).toEqual(["received"]);
    expect(to("received", "pre_auth")).toEqual(["sent-to-tpa"]);
    expect(to("sent-to-tpa", "pre_auth")).toEqual([
      "tpa-reviewing", "accepted", "declined", "more-information-needed"]);
    expect(to("tpa-reviewing", "pre_auth")).toEqual([
      "accepted", "declined", "more-information-needed"]);
    expect(to("more-information-needed", "pre_auth"))
      .toEqual(["sent-to-tpa"]);
    expect(to("closed", "pre_auth")).toEqual([]);
  });
  it("ends an accepted claim as paid and a pre-approval as authorised",
    () => {
      expect(movesFrom("accepted", "medical_reimbursement")[0]!.to)
        .toBe("paid");
      expect(movesFrom("accepted", "pre_auth")[0]!.to).toBe("authorised");
      for (const s of ["paid", "authorised", "declined"] as const) {
        expect(movesFrom(s, "pre_auth").map((m) => m.to))
          .toEqual(["closed"]);
      }
    });
  it("keeps the administrator's answer a separate kind of step", () => {
    const kinds = movesFrom("sent-to-tpa", "pre_auth")
      .map((m) => m.kind);
    expect(new Set(kinds)).toEqual(new Set(["answer"]));
    expect(movesFrom("received", "pre_auth")[0]!.kind).toBe("ours");
  });
  it("says who acts now", () => {
    expect(actorOf("received")).toBe("handler");
    expect(actorOf("sent-to-tpa")).toBe("administrator");
    expect(actorOf("more-information-needed")).toBe("handler");
    expect(actorOf("closed")).toBe("nobody");
  });
});

describe("the story reducer", () => {
  const c = med.find((x) => x.status === "received")!;
  it("appends a step and ignores a repeat from a stale state", () => {
    const a = { type: "broker-medical-step" as const, claimId: c.id,
      step: step("received", "sent-to-tpa", "2026-10-27T10:05") };
    const once = reduceMed(MED_INITIAL, a);
    expect(once.brokerMedical[c.id]).toHaveLength(1);
    expect(reduceMed(once, a)).toBe(once);
  });
  it("gives each step its own time and keeps the history", () => {
    const s1 = step("received", "sent-to-tpa", "2026-10-27T10:05");
    const s2 = step("sent-to-tpa", "more-information-needed",
      "2026-10-27T10:31");
    const s3 = step("more-information-needed", "sent-to-tpa",
      "2026-10-27T11:02");
    const out = withSteps(c, [s1, s2, s3]);
    expect(out.status).toBe("sent-to-tpa");
    expect(out.history.slice(c.history.length).map((h) => h.at))
      .toEqual(["2026-10-27T10:05", "2026-10-27T10:31",
        "2026-10-27T11:02"]);
    expect(out.history.slice(0, c.history.length)).toEqual(c.history);
    expect(out.history.at(-2)!.by).toBe("tpa");
  });
  it("settles the amount when paid and leaves other claims alone", () => {
    const open = med.find((x) => x.settledFils === undefined)!;
    const paid = withSteps(open, [step(open.status as MedStatus,
      "paid", "2026-10-27T10:05")]);
    expect(paid.settledFils).toBe(open.claimedFils);
    expect(withSteps(open, undefined)).toBe(open);
    const all = claimsWithSteps(book.claims, { brokerMedical: {} });
    expect(all).toEqual(book.claims);
  });
  it("shows on the rows the screens read", () => {
    const s = step(c.status as MedStatus, "sent-to-tpa",
      "2026-10-27T10:05");
    const rows = medicalClaimRows(book, [], { [c.id]: [s] });
    expect(rows.find((r) => r.id === c.id)!.status).toBe("sent-to-tpa");
  });
});

describe("audit", () => {
  const make = (code: string, area: string, subject: object,
    text: string) => ({ code, area, subject, text });
  const ctx = { who: "Faisal", make } as never;
  it("names who did what and keeps the answer its own line", () => {
    const ours = medAudit({ type: "broker-medical-step", claimId: "clm-1",
      step: step("received", "sent-to-tpa", "x") }, ctx) as never as
      { text: string };
    expect(ours.text).toContain("Faisal moved the claim");
    const reply = medAudit({ type: "broker-medical-step", claimId: "clm-1",
      step: step("sent-to-tpa", "accepted", "x") }, ctx) as never as
      { text: string };
    expect(reply.text).toContain("administrator's answer");
    expect(reply.text).not.toMatch(/approved/i);
  });
});

describe("one word per state", () => {
  it("every screen reads the same staff word", () => {
    for (const [k, v] of Object.entries(STATE_WORD)) {
      expect(v).toBe(STAFF_WORD[k as keyof typeof STAFF_WORD]);
    }
    for (const [k, v] of Object.entries(STATUS_WORD)) {
      expect(v.en).toBe(STAFF_WORD[k as keyof typeof STAFF_WORD]);
    }
    for (const k of Object.keys(STAFF_WORD)) {
      expect((DESK as Record<string, string>)[`state.${k}`])
        .toBe(STAFF_WORD[k as keyof typeof STAFF_WORD]);
    }
  });
  it("the client app reads the one client word", () => {
    for (const [k, v] of Object.entries(CLAIM_STATUS)) {
      expect(v.word).toBe(CLIENT_WORD[k as keyof typeof CLIENT_WORD]);
    }
    expect(STAFF_WORD.received).toBe("Received");
    expect(CLIENT_WORD.received).toBe("With your handler");
  });
  it("never says approved", () => {
    for (const w of [...Object.values(STAFF_WORD),
      ...Object.values(CLIENT_WORD)]) {
      expect(w).not.toMatch(/approv/i);
    }
  });
});

describe("plurals", () => {
  it("has a singular line for one item, one year and one day", async () => {
    const { EN: desk } = await import("../../src/broker-claimdesk/words");
    const { EN: reimb } = await import(
      "../../src/broker-motorclaims/reimburse/words");
    expect(desk["send.missingNote.one"]).toMatch(/^1 item is /);
    expect(reimb["tl.ageYears.one"]).toMatch(/^1 year /);
    expect(reimb["tl.why.text"]).not.toMatch(/half up/);
  });
});
