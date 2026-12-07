import { mulDiv } from "@payroll/engine";
import { PACKS, enabled, resolvePack } from "@payroll/tenant";
import {
  buildBrokerBook,
  IN_FORCE,
  type BrokerBook,
} from "@payroll/demo-data/broker-data";
import { describe, expect, it } from "vitest";
import { brokerFleetAudit } from "../../src/broker-fleets/audit";
import {
  buildFleetGroups,
  fleetByKey,
  MULTI_CAR_BANDS,
  multiCarBps,
  multiCarWords,
} from "../../src/broker-fleets/rules";
import {
  BROKER_FLEET_INITIAL,
  reduceBrokerFleet,
  renewalOf,
  type FleetRenewal,
} from "../../src/broker-fleets/state";
import type { AuditCtx } from "../../src/kernel/define";
import { registry } from "../../src/kernel/registry";

/** The broker book is built once: it is the fictional data set. */
const book: BrokerBook = buildBrokerBook();

describe("the multi-car discount rule", () => {
  it("one car, no discount; the bands step up with the count", () => {
    expect(multiCarBps(0)).toBe(0n);
    expect(multiCarBps(1)).toBe(0n);
    expect(multiCarBps(2)).toBe(500n);
    expect(multiCarBps(3)).toBe(800n);
    expect(multiCarBps(4)).toBe(800n);
    expect(multiCarBps(5)).toBe(1000n);
    expect(multiCarBps(40)).toBe(1000n);
  });

  it("the bands cover every count from 2 with no gap or overlap", () => {
    for (let n = 2; n <= 60; n++) {
      const hits = MULTI_CAR_BANDS.filter((b) => n >= b.from &&
        (b.to === null || n <= b.to));
      expect([n, hits.length]).toEqual([n, 1]);
    }
  });

  it("says the rule in plain words", () => {
    expect(multiCarWords(1)).toBe("No multi-car discount");
    expect(multiCarWords(3)).toBe("8% multi-car discount at renewal");
    expect(multiCarWords(12)).toBe("10% multi-car discount at renewal");
  });
});

describe("the fleets of the book", () => {
  const groups = buildFleetGroups(book);

  it("holds the two sample fleets at their sizes", () => {
    const harbour = groups.find((g) => g.key ===
      `company:${book.clients[0]!.id}`);
    const dunes = groups.find((g) => g.key ===
      `company:${book.clients[1]!.id}`);
    expect(harbour?.vehicleIds.length).toBe(20);
    expect(dunes?.vehicleIds.length).toBe(12);
    expect(harbour?.kind).toBe("company");
  });

  it("every fleet has at least two vehicles and a rule-true discount",
    () => {
      expect(groups.length).toBeGreaterThan(0);
      for (const g of groups) {
        expect([g.key, g.vehicleIds.length >= 2]).toEqual([g.key, true]);
        expect(g.discountBps).toBe(multiCarBps(g.vehicleIds.length));
      }
    });

  it("works each group's motor premium from the live policies alone",
    () => {
      for (const g of groups) {
        const mine = new Set(g.vehicleIds);
        const live = book.policies.filter((p) => IN_FORCE.includes(p.status) &&
          p.kind.startsWith("motor_") &&
          p.vehicleIds.some((id) => mine.has(id)));
        const motor = live.reduce((s, p) => s + p.premiumFils, 0n);
        expect([g.key, g.motorPremiumFils]).toEqual([g.key, motor]);
        expect([g.key, g.policyIds.length]).toEqual([g.key, live.length]);
      }
    });

  it("rounds the discount in whole fils, half up, on the premium", () => {
    for (const g of groups) {
      const want = mulDiv(g.motorPremiumFils, g.discountBps, 10000n,
        "HALF_UP");
      expect([g.key, g.discountFils]).toEqual([g.key, want]);
      expect(typeof g.discountFils).toBe("bigint");
    }
  });

  it("a single-car owner is not a fleet", () => {
    const solo = book.clients.find((c) => c.kind === "individual" &&
      book.vehicles.filter((v) => v.ownerId === c.id).length === 1 &&
      c.householdId === undefined);
    if (solo === undefined) return;
    expect(groups.some((g) => g.key.endsWith(solo.id))).toBe(false);
  });

  it("fleetByKey finds a fleet and refuses an unknown key", () => {
    const first = groups[0]!;
    expect(fleetByKey(book, first.key)?.name).toBe(first.name);
    expect(fleetByKey(book, "company:nobody")).toBeNull();
  });
});

describe("the one-step fleet renewal", () => {
  const renewal: FleetRenewal = { groupKey: "company:x",
    vehicleCount: 3, startedOn: book.today, role: "manager" };

  it("starts a renewal and reads it back", () => {
    const s = reduceBrokerFleet(BROKER_FLEET_INITIAL, {
      type: "broker-fleet-renew", renewal });
    expect(renewalOf(s, "company:x")).toEqual(renewal);
    expect(renewalOf(s, "company:other")).toBeNull();
  });

  it("starting again replaces the record, never adds a second", () => {
    const once = reduceBrokerFleet(BROKER_FLEET_INITIAL, {
      type: "broker-fleet-renew", renewal });
    const again = reduceBrokerFleet(once, { type: "broker-fleet-renew",
      renewal: { ...renewal, vehicleCount: 4 } });
    expect(Object.keys(again.brokerFleetRenewals)).toEqual(["company:x"]);
    expect(renewalOf(again, "company:x")?.vehicleCount).toBe(4);
  });

  it("undo removes the record and leaves the others", () => {
    const two = reduceBrokerFleet(
      reduceBrokerFleet(BROKER_FLEET_INITIAL, { type: "broker-fleet-renew",
        renewal }),
      { type: "broker-fleet-renew", renewal: { ...renewal,
        groupKey: "family:y" } });
    const back = reduceBrokerFleet(two, { type: "broker-fleet-renew-undo",
      groupKey: "company:x" });
    expect(renewalOf(back, "company:x")).toBeNull();
    expect(renewalOf(back, "family:y")?.groupKey).toBe("family:y");
    expect(renewalOf(two, "company:x")).not.toBeNull();
  });

  it("never mutates the state it was given", () => {
    const before = JSON.stringify(BROKER_FLEET_INITIAL);
    reduceBrokerFleet(BROKER_FLEET_INITIAL, { type: "broker-fleet-renew",
      renewal });
    expect(JSON.stringify(BROKER_FLEET_INITIAL)).toBe(before);
  });
});

describe("the trail lines name no amount and no person", () => {
  /** Only what the audit reads: the actor and the line maker. */
  const ctx = { who: "Sara", make: (action: string, area: string,
    subject: { kind: string; id: string; label: string },
    summary: string) => ({ action, area, subject, summary }) } as
    unknown as AuditCtx;

  it("a start and an undo each write one line in people", () => {
    const start = brokerFleetAudit({ type: "broker-fleet-renew",
      renewal: { groupKey: "company:x", vehicleCount: 3,
        startedOn: book.today, role: "gm" } },
      ctx);
    expect(start).toMatchObject({
      action: "people.broker-fleet-renewal-started", area: "people" });
    expect(start?.summary).toContain("3 vehicles");
    const undo = brokerFleetAudit({ type: "broker-fleet-renew-undo",
      groupKey: "company:x" },
      ctx);
    expect(undo?.action).toBe("people.broker-fleet-renewal-undone");
    expect(start?.summary).not.toMatch(/AED|\d{3,}/);
  });
});

describe("the sector gate: broker on, every other company off", () => {
  const config = (id: string) => {
    const r = resolvePack(PACKS[id]!);
    if (!r.ok) throw new Error(JSON.stringify(r.problems));
    return r.config;
  };
  const manifests = registry().modules;

  it("is on for the broker company", () => {
    expect(enabled(config("sahra"), "broker-fleets", manifests)).toBe(true);
  });

  it("is off for the bank and the other demo companies", () => {
    for (const id of ["zarqan", "najma", "mirsal", "elnilein"]) {
      expect([id, enabled(config(id), "broker-fleets", manifests)])
        .toEqual([id, false]);
    }
  });
});
