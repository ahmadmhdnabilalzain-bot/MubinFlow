import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { addDays, diffDays } from "@payroll/demo-data/broker/dates";
import { BROKER_TODAY } from "@payroll/demo-data/broker/types";
import { describe, expect, it } from "vitest";
import {
  groupOf, groupTotals, GROUP_ORDER, remindersFor, renewalRows,
  bandStateOf, renewalStateOf, renewalsWaitingFor, registrationOf,
  REMINDER_DAYS, type RenewalRow,
} from "../../src/broker-renewals/schedule";

const book = buildBrokerBook();
const rows = renewalRows(book);
const count = (g: RenewalRow["group"]) =>
  rows.filter((r) => r.group === g).length;

describe("groupOf: the list's bands", () => {
  it("puts each day count in its band, edges included", () => {
    expect(groupOf(0, false)).toBe("d15");
    expect(groupOf(15, false)).toBe("d15");
    expect(groupOf(16, false)).toBe("d30");
    expect(groupOf(30, false)).toBe("d30");
    expect(groupOf(31, false)).toBe("d45");
    expect(groupOf(45, false)).toBe("d45");
    expect(groupOf(46, false)).toBe("later");
    expect(groupOf(90, false)).toBe("later");
  });
  it("leaves out anything beyond 90 days", () => {
    expect(groupOf(91, false)).toBeNull();
  });
  it("sends every lapsed policy to the lapse list", () => {
    expect(groupOf(-1, false)).toBe("lapsed");
    expect(groupOf(30, true)).toBe("lapsed");
  });
});

describe("renewalRows on the demo book", () => {
  it("lists every policy in force that ends within 90 days", () => {
    const inForce = book.policies.filter((p) => (p.status === "live"
      || p.status === "renewal-due") && diffDays(book.today, p.end) <= 90
      && diffDays(book.today, p.end) >= 0);
    expect(rows.filter((r) => r.group !== "lapsed").length)
      .toBe(inForce.length);
  });
  it("puts each renewal-due policy in a 45, 30 or 15 day band", () => {
    const due = rows.filter((r) => r.state !== "lapsed"
      && book.policies.find((p) => p.id === r.policyId)!.status
        === "renewal-due");
    for (const r of due) expect(["d45", "d30", "d15"]).toContain(r.group);
  });
  it("lists every lapsed policy and no renewed or cancelled term", () => {
    const lapsed = book.policies.filter((p) => p.status === "lapsed");
    expect(count("lapsed")).toBe(lapsed.length);
    const ids = new Set(rows.map((r) => r.policyId));
    for (const p of book.policies) {
      if (p.status === "renewed" || p.status === "cancelled") {
        expect(ids.has(p.id)).toBe(false);
      }
    }
  });
  it("orders the rows by days left, then policy number", () => {
    const sorted = [...rows].sort((a, b) => a.daysLeft - b.daysLeft
      || a.policyNo.localeCompare(b.policyNo));
    expect(rows.map((r) => r.policyId)).toEqual(
      sorted.map((r) => r.policyId));
  });
  it("gives every row a client, an insurer and a whole-fils premium", () => {
    for (const r of rows) {
      expect(r.clientName.length).toBeGreaterThan(0);
      expect(r.insurerName).toContain("Demo");
      expect(typeof r.totalFils).toBe("bigint");
    }
  });
  it("shows a registration date for motor and none for medical", () => {
    for (const r of rows) {
      if (r.line === "motor") {
        expect(r.registrationDue).not.toBeNull();
      } else {
        expect(r.registrationDue).toBeNull();
      }
    }
  });
});

describe("reminders", () => {
  it("are 45, 30 and 15 days before the end, on the preferred channel",
    () => {
      const p = book.policies.find((x) => x.status === "live")!;
      const steps = remindersFor(p, "whatsapp", BROKER_TODAY);
      expect(steps.map((s) => s.daysBefore)).toEqual([...REMINDER_DAYS]);
      expect(steps.map((s) => s.onDate)).toEqual(
        REMINDER_DAYS.map((d) => addDays(p.end, -d)));
      for (const s of steps) expect(s.channel).toBe("whatsapp");
    });
  it("are sent, due or scheduled by the demo day", () => {
    const end = addDays(BROKER_TODAY, 30);
    const p = { ...book.policies[0]!, end };
    const states = remindersFor(p, "sms", BROKER_TODAY)
      .map((s) => s.state);
    // 45 days before the end fell 15 days ago; 30 is due today; 15 is
    // still to come.
    expect(states).toEqual(["sent", "due", "scheduled"]);
  });
  it("have stable ids", () => {
    const p = book.policies[0]!;
    const a = remindersFor(p, "email", BROKER_TODAY).map((s) => s.id);
    const b = remindersFor(p, "email", BROKER_TODAY).map((s) => s.id);
    expect(a).toEqual(b);
    expect(a[0]).toBe(`rem-${p.id}-45`);
  });
});

describe("registration and totals", () => {
  it("takes the earliest registration expiry of the vehicles", () => {
    const motor = book.policies.find((p) => p.vehicleIds.length > 1);
    if (motor === undefined) return;
    const dates = motor.vehicleIds.map((id) =>
      book.vehicles.find((v) => v.id === id)!.registrationExpiry);
    expect(registrationOf(motor, book.vehicles)).toBe(
      [...dates].sort()[0]);
  });
  it("totals each group in whole fils", () => {
    const totals = groupTotals(rows);
    expect(totals.map((t) => t.group)).toEqual([...GROUP_ORDER]);
    const all = totals.reduce((a, t) => a + t.premiumFils, 0n);
    expect(all).toBe(rows.reduce((a, r) => a + r.totalFils, 0n));
  });
});

describe("shared states and the waiting-for selector", () => {
  it("takes each row's state from the book, else from its day band", () => {
    const recorded = new Map(book.renewals.map((r) => [r.policyId,
      r.state]));
    for (const r of rows) {
      expect(renewalStateOf(r)).toBe(recorded.get(r.policyId)
        ?? bandStateOf(r.group));
    }
  });
  it("gives the producer only the work that waits on them", () => {
    const mine = renewalsWaitingFor(rows, "employee");
    for (const r of mine) {
      expect(r.state).not.toBe("renewal-quoted");
      expect(r.group).not.toBe("later");
    }
    expect(renewalsWaitingFor(rows, "gm")).toEqual([]);
    expect(renewalsWaitingFor(rows, "finance_officer")).toEqual([]);
  });
  it("shows the quoted renewals as waiting on the client", () => {
    const quoted = rows.filter((r) => r.state === "renewal-quoted");
    for (const r of quoted) {
      expect(renewalsWaitingFor(rows, "employee")).not.toContainEqual(r);
    }
  });
});
