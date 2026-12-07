import { fils, mulDiv } from "@payroll/engine";
import { buildBrokerBook } from "@payroll/demo-data/broker-data";
import { describe, expect, it } from "vitest";
import {
  defaultEffective, effectiveProblem, fleetBody, fleetFigures, fleetSteps,
} from "../../src/broker-fleets/endorse";
import { renewalQuotation } from "../../src/broker-fleets/renewal";
import {
  buildFleetGroups, discountRuleWords, registrationExpired,
} from "../../src/broker-fleets/rules";
import {
  BROKER_FLEET_INITIAL, reduceBrokerFleet, type BrokerFleetSlice,
  type FleetBody, type FleetEndorseKind,
} from "../../src/broker-fleets/state";
import { fleetView } from "../../src/broker-fleets/view";
import { invoiceOf } from "../../src/broker-group-medical/invoice";
import {
  BKPREM_INITIAL, reduceBkPrem,
} from "../../src/broker-premiums/state";

const book = buildBrokerBook();
const stamp = { by: "Test person", role: "employee" as const,
  on: "2026-11-01" };
const START = "2026-01-01";
const END = "2026-12-31";
const ANNUAL = fils(800_000n);

const figs = (kind: FleetEndorseKind, before: number, on = "2026-11-01") =>
  fleetFigures(kind, ANNUAL, before, START, END, on);

describe("fleet pro-rata maths (whole fils, half up, VAT 5%)", () => {
  it("adds a vehicle: annual after the discount x days left / year", () => {
    const f = figs("add", 4, "2026-11-01");
    // The fifth vehicle joins at the 10% band.
    expect(f.discountBps).toBe(1000);
    expect(f.discountFils).toBe(fils(80_000n));
    expect(f.netAnnualFils).toBe(fils(720_000n));
    expect(f.daysRemaining).toBe(61);
    expect(f.termDays).toBe(365);
    expect(f.proRataFils).toBe(mulDiv(fils(720_000n), 61n, 365n,
      "HALF_UP"));
    expect(f.vatFils).toBe(mulDiv(f.proRataFils, 5n, 100n, "HALF_UP"));
    expect(f.totalFils).toBe(fils(f.proRataFils + f.vatFils));
  });

  it("a removal is the exact opposite of the same addition", () => {
    const add = figs("add", 4);
    const gone = figs("remove", 5);
    expect(gone.proRataFils).toBe(fils(-add.proRataFils));
    expect(gone.vatFils).toBe(fils(-add.vatFils));
    expect(gone.totalFils).toBe(fils(-add.totalFils));
    expect(gone.totalFils < 0n).toBe(true);
  });

  it("crossing a discount threshold changes the band used", () => {
    expect(figs("add", 1).discountBps).toBe(500);
    expect(figs("add", 2).discountBps).toBe(800);
    expect(figs("add", 3).discountBps).toBe(800);
    expect(figs("add", 4).discountBps).toBe(1000);
    expect(figs("remove", 5).discountBps).toBe(1000);
    expect(figs("remove", 4).discountBps).toBe(800);
    expect(figs("add", 4).totalFils < figs("add", 3).totalFils).toBe(true);
  });

  it("the last day counts: effective on the last day is one day", () => {
    const f = figs("add", 4, END);
    expect(f.daysRemaining).toBe(1);
    expect(f.proRataFils).toBe(mulDiv(fils(720_000n), 1n, 365n,
      "HALF_UP"));
  });

  it("explains every step in order, with the arithmetic in words", () => {
    const steps = fleetSteps(figs("add", 4));
    expect(steps.map((x) => x.key)).toEqual(["annual", "discount", "net",
      "left", "term", "prorata", "vat", "total"]);
    expect(steps[1]?.how).toBe("10% for 5 vehicles");
    expect(steps[5]?.how).toBe("61 / 365");
    expect(steps[0]?.fils).toBe(ANNUAL);
  });

  it("checks the effective date", () => {
    expect(effectiveProblem("2026-11-01", START, END, "2026-11-01"))
      .toBeNull();
    expect(effectiveProblem("nov", START, END, "2026-11-01"))
      .toMatch(/year-month-day/);
    expect(effectiveProblem("2027-01-02", START, END, "2026-11-01"))
      .toMatch(/inside the policy year/);
    expect(effectiveProblem("2026-08-01", START, END, "2026-11-01"))
      .toMatch(/60 days/);
    expect(defaultEffective("2025-12-01", START, END)).toBe(START);
    expect(defaultEffective("2027-05-01", START, END)).toBe(END);
  });
});

describe("the rule and the registration flag", () => {
  it("says the rule the data uses, in words", () => {
    expect(discountRuleWords()).toBe("2 vehicles: 5% off. 3 to 4 " +
      "vehicles: 8% off. 5 or more vehicles: 10% off.");
  });

  it("flags only registrations before the demo's today", () => {
    expect(registrationExpired("2026-10-07", "2026-11-01")).toBe(true);
    expect(registrationExpired("2026-11-01", "2026-11-01")).toBe(false);
    expect(registrationExpired("2027-04-03", "2026-11-01")).toBe(false);
    const harbour = buildFleetGroups(book).find((g) => g.vehicleIds.length
      === 20)!;
    const past = book.vehicles.filter((v) => harbour.vehicleIds
      .includes(v.id) && registrationExpired(v.registrationExpiry,
      book.today));
    expect(past.length).toBeGreaterThan(0);
  });
});

const group = buildFleetGroups(book)[0]!;
const view0 = fleetView(book, group, []);
const body = (kind: FleetEndorseKind, id: string): FleetBody => fleetBody({
  kind, groupKey: group.key, clientId: view0.clientId!,
  policyId: view0.policyId!, effectiveOn: "2026-11-01",
  vehicle: { id, plate: "DX A 1", make: "Demo", model: "Van", year: 2024,
    vehicleClass: "van", use: "business", valueFils: fils(9_000_000n),
    registrationExpiry: "2027-06-01" },
  figures: figs(kind, view0.count), stamp });

describe("the endorsement store and the premium book path", () => {
  const step = (s: BrokerFleetSlice, a: Parameters<
    typeof reduceBrokerFleet>[1]) => reduceBrokerFleet(s, a);

  it("records, refuses a duplicate and moves one state at a time", () => {
    let s = step(BROKER_FLEET_INITIAL, { type: "broker-fleet-endorse",
      endorsement: body("add", "bfv-001") });
    s = step(s, { type: "broker-fleet-endorse",
      endorsement: body("add", "bfv-001") });
    expect(s.brokerFleetEndorsements).toHaveLength(1);
    const id = s.brokerFleetEndorsements[0]!.id;
    expect(id).toBe("bfl-end-001");
    // Cannot skip "sent to the insurer".
    const skip = step(s, { type: "broker-fleet-advance", id,
      to: "confirmed", step: stamp });
    expect(skip.brokerFleetEndorsements[0]!.status).toBe("requested");
    for (const to of ["sent-to-insurer", "confirmed"] as const) {
      s = step(s, { type: "broker-fleet-advance", id, to, step: stamp });
    }
    expect(s.brokerFleetEndorsements[0]!.trail).toHaveLength(3);
  });

  it("the confirmed charge becomes one premium invoice", () => {
    const e = { ...step(BROKER_FLEET_INITIAL, { type:
      "broker-fleet-endorse", endorsement: body("add", "bfv-001") })
      .brokerFleetEndorsements[0]! };
    const own = reduceBkPrem({ bkPrem: BKPREM_INITIAL.bkPrem },
      { type: "bkprem-endorsement-invoice", endorsementId: e.id,
        clientId: e.clientId, policyId: e.policyId, netFils: e.proRataFils,
        vatFils: e.vatFils, stamp }).bkPrem;
    const inv = invoiceOf(own, e.id)!;
    expect(inv.credit).toBe(false);
    expect(inv.no).toMatch(/^INV-2026-/);
    expect(inv.totalFils).toBe(e.totalFils);
  });

  it("a removal becomes a credit note and cannot be taken back after",
    () => {
      let s = step(BROKER_FLEET_INITIAL, { type: "broker-fleet-endorse",
        endorsement: body("remove", view0.rows[0]!.id) });
      const e = s.brokerFleetEndorsements[0]!;
      const own = reduceBkPrem({ bkPrem: BKPREM_INITIAL.bkPrem },
        { type: "bkprem-endorsement-invoice", endorsementId: e.id,
          clientId: e.clientId, policyId: e.policyId,
          netFils: e.proRataFils, vatFils: e.vatFils, stamp }).bkPrem;
      const inv = invoiceOf(own, e.id)!;
      expect(inv.credit).toBe(true);
      expect(inv.no).toMatch(/^CN-2026-/);
      expect(inv.totalFils).toBe(e.totalFils);
      for (const to of ["sent-to-insurer", "confirmed", "credited"] as
        const) {
        s = step(s, { type: "broker-fleet-advance", id: e.id, to,
          step: stamp });
      }
      s = step(s, { type: "broker-fleet-endorse-undo", id: e.id });
      expect(s.brokerFleetEndorsements[0]!.undone).toBe(false);
    });

  it("taking back before invoicing removes its effect on the fleet", () => {
    let s = step(BROKER_FLEET_INITIAL, { type: "broker-fleet-endorse",
      endorsement: body("add", "bfv-001") });
    expect(fleetView(book, group, s.brokerFleetEndorsements).count)
      .toBe(view0.count + 1);
    s = step(s, { type: "broker-fleet-endorse-undo",
      id: s.brokerFleetEndorsements[0]!.id });
    expect(fleetView(book, group, s.brokerFleetEndorsements).count)
      .toBe(view0.count);
  });
});

describe("the fleet view and the renewal quotation", () => {
  it("adding and removing move the count, the band and the premium", () => {
    const two = buildFleetGroups(book).find((g) =>
      g.vehicleIds.length === 2)!;
    const base = fleetView(book, two, []);
    expect(base.discountBps).toBe(500);
    const add = fleetBody({ kind: "add", groupKey: two.key,
      clientId: base.clientId!, policyId: base.policyId!,
      effectiveOn: "2026-11-01", vehicle: { id: "bfv-009", plate: "X",
        make: "Demo", model: "Car", year: 2024, vehicleClass: "saloon",
        use: "private", valueFils: fils(8_000_000n),
        registrationExpiry: "2027-01-01" },
      figures: figs("add", 2), stamp });
    const after = fleetView(book, two, [{ ...add, id: "e1",
      status: "requested", trail: [], undone: false }]);
    expect(after.count).toBe(3);
    expect(after.discountBps).toBe(800);
    expect(after.motorPremiumFils).toBe(fils(base.motorPremiumFils +
      ANNUAL));
  });

  it("the renewal quotation carries the discount and the working", () => {
    const g = buildFleetGroups(book).find((x) => x.vehicleIds.length >= 5)!;
    const v = fleetView(book, g, []);
    const policy = book.policies.find((p) => p.id === v.policyId)!;
    const q = renewalQuotation({ id: "bq-0001", book, view: v, policy,
      today: book.today, name: g.name })!;
    expect(q.status).toBe("draft");
    expect(q.options).toHaveLength(1);
    expect(q.options[0]!.premium).toBe(fils(v.motorPremiumFils -
      v.discountFils));
    expect(q.options[0]!.why.join(" ")).toContain("10% off");
    expect(q.notes).toContain("10% multi-car discount carried");
  });
});
