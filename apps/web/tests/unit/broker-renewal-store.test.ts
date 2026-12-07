import { describe, expect, it } from "vitest";
import { INITIAL } from "../../src/demo/state";
import {
  BROKER_RENEWAL_INITIAL, LOST_REASONS, isLostReason, lostReasonWord,
  outcomeError, reduceBrokerRenewal, NOTE_MAX, type RenewalOutcome,
} from "../../src/broker-renewals/state";
import {
  outcomeOf, outcomesOfClient, remindersOf,
} from "../../src/broker-renewals/count";

const base: RenewalOutcome = { policyId: "pol-001", clientId: "cli-001",
  outcome: "lost", reason: "price", note: "", by: "employee",
  on: "2026-12-07" };
const start = { ...INITIAL, ...BROKER_RENEWAL_INITIAL };
const close = (s: typeof start, o: RenewalOutcome) =>
  reduceBrokerRenewal(s, { type: "broker-renewal-close", outcome: o });

describe("the reason list", () => {
  it("is a short fixed list with plain words and no approval word", () => {
    expect(LOST_REASONS.length).toBeGreaterThanOrEqual(4);
    expect(LOST_REASONS.length).toBeLessThanOrEqual(8);
    expect(new Set(LOST_REASONS.map((r) => r.id)).size)
      .toBe(LOST_REASONS.length);
    for (const r of LOST_REASONS) {
      expect(r.word).not.toMatch(/approv/i);
      expect(lostReasonWord(r.id)).toBe(r.word);
      expect(isLostReason(r.id)).toBe(true);
    }
    expect(isLostReason("made-up")).toBe(false);
  });

  it("includes price, another broker and no response", () => {
    const ids = LOST_REASONS.map((r) => r.id) as string[];
    expect(ids).toEqual(expect.arrayContaining(
      ["price", "other-broker", "no-response", "other"]));
  });
});

describe("outcomeError", () => {
  it("a lost renewal needs a reason from the list", () => {
    expect(outcomeError({ ...base, reason: null })).not.toBeNull();
    expect(outcomeError(base)).toBeNull();
  });

  it("'another reason' needs words, a renewal needs none", () => {
    expect(outcomeError({ ...base, reason: "other", note: " " }))
      .not.toBeNull();
    expect(outcomeError({ ...base, reason: "other", note: "Sold the car" }))
      .toBeNull();
    expect(outcomeError({ ...base, outcome: "renewed", reason: null }))
      .toBeNull();
  });

  it("a note has a ceiling", () => {
    expect(outcomeError({ ...base, note: "x".repeat(NOTE_MAX + 1) }))
      .not.toBeNull();
  });
});

describe("the store", () => {
  it("keeps one outcome per policy, the latest standing", () => {
    const a = close(start, base);
    const b = close(a, { ...base, outcome: "renewed", reason: null });
    expect(b.brokerRenewal.outcomes).toHaveLength(1);
    expect(outcomeOf(b.brokerRenewal, "pol-001")?.outcome)
      .toBe("renewed");
    expect(outcomeOf(b.brokerRenewal, "pol-001")?.reason).toBeNull();
  });

  it("stores the reason and the trimmed note of a lost renewal", () => {
    const s = close(start, { ...base, reason: "other", note: "  Moved  " });
    const o = outcomeOf(s.brokerRenewal, "pol-001")!;
    expect([o.reason, o.note]).toEqual(["other", "Moved"]);
    expect(outcomesOfClient(s.brokerRenewal, "cli-001")).toHaveLength(1);
    expect(outcomesOfClient(s.brokerRenewal, "cli-002")).toHaveLength(0);
  });

  it("ignores a lost renewal with no reason, and changes no state", () => {
    expect(close(start, { ...base, reason: null })).toBe(start);
  });

  it("logs reminders with stable, unrepeated ids", () => {
    const r = { policyId: "pol-001", clientId: "cli-001",
      channel: "whatsapp" as const, on: "2026-12-07", by: "employee" as const };
    const a = reduceBrokerRenewal(start,
      { type: "broker-renewal-remind", reminder: r });
    const b = reduceBrokerRenewal(a,
      { type: "broker-renewal-remind", reminder: r });
    expect(b.brokerRenewal.reminders.map((x) => x.id))
      .toEqual(["rr-0001", "rr-0002"]);
    expect(remindersOf(b.brokerRenewal, "pol-001")).toHaveLength(2);
    expect(remindersOf(b.brokerRenewal, "pol-002")).toHaveLength(0);
  });
});
