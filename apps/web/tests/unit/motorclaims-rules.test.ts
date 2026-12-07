import { describe, expect, it } from "vitest";
import { parseAed } from "@payroll/engine";
import {
  FAULT_LABELS, MILESTONES, PHOTO_ANGLES, allowedMoves, canMove,
  clientMessage, excessApplies, missingPhotos, moveTo, policyBanner,
  routeClaim, MotorClaimError, type FaultLabelRow,
} from "../../src/motorclaims";
import { FACTS, TERMS, withFacts, withTerms } from "./motorclaims-fixtures";

/* Own table so no test reads the placeholder meaning text. */
const TABLE: FaultLabelRow[] = [
  { label: "green", meaning: "m", atFault: "no" },
  { label: "red", meaning: "m", atFault: "yes" },
  { label: "white", meaning: "m", atFault: "unknown" },
];

describe("fault label table", () => {
  it("has green, red and white, each with a meaning", () => {
    expect(FAULT_LABELS.map((r) => r.label)).toEqual(
      ["green", "red", "white"]);
    for (const r of FAULT_LABELS) expect(r.meaning.length).toBeGreaterThan(0);
  });
});

describe("policyBanner", () => {
  it("states repair type with a reason, both types", () => {
    const a = policyBanner(withTerms({ repairType: "agency" }), "red", TABLE);
    const n = policyBanner(TERMS, "red", TABLE);
    expect(a.repair.type).toBe("agency");
    expect(n.repair.type).toBe("network-garage");
    expect(n.repair.reason).toContain("network garage");
    expect(a.repair.reason).not.toBe(n.repair.reason);
  });
  it("excess applies when at fault", () => {
    const b = policyBanner(TERMS, "red", TABLE);
    expect(b.excess).toMatchObject({ applies: "yes", amount: parseAed("500") });
    expect(b.excess.reason).toContain("AED 500.00");
  });
  it("excess does not apply when not at fault and policy waives it", () => {
    expect(policyBanner(TERMS, "green", TABLE).excess.applies).toBe("no");
  });
  it("excess applies when not at fault if the policy says so", () => {
    const t = withTerms({ excessAppliesWhenNotAtFault: true });
    expect(excessApplies(t, "green", TABLE)).toBe("yes");
    expect(excessApplies(t, null, TABLE)).toBe("yes");
  });
  it("is to-confirm for unknown fault, white or missing", () => {
    expect(excessApplies(TERMS, null, TABLE)).toBe("to-confirm");
    expect(excessApplies(TERMS, "white", TABLE)).toBe("to-confirm");
    expect(policyBanner(TERMS, null, TABLE).excess.reason)
      .toContain("still to be confirmed");
  });
  it("is to-confirm when the label is missing from the table", () => {
    expect(excessApplies(TERMS, "red", [])).toBe("to-confirm");
  });
  it("reports add-ons covered or not, with a reason each", () => {
    const b = policyBanner(TERMS, "red", TABLE);
    expect(b.addOns.replacementCar.covered).toBe(true);
    expect(b.addOns.roadsideHelp.covered).toBe(false);
    expect(b.addOns.roadsideHelp.reason).toContain("not covered");
  });
  it("works with the default table", () => {
    expect(policyBanner(TERMS, "red").excess.applies).toBe("yes");
  });
});

describe("routeClaim", () => {
  it("destroyed car goes to total loss", () => {
    expect(routeClaim(TERMS, FACTS, "car-destroyed").route)
      .toBe("total-loss");
  });
  it("paid already goes to reimbursement when cash is allowed", () => {
    const r = routeClaim(TERMS, FACTS, "paid-already");
    expect(r.route).toBe("reimbursement");
    expect(r.handlerNotes).toEqual([]);
  });
  it("paid already without cash settlement goes to garage with a note", () => {
    const r = routeClaim(
      withTerms({ cashSettlementAllowed: false }), FACTS, "paid-already");
    expect(r.route).toBe("garage");
    expect(r.handlerNotes[0]).toContain("does not allow cash settlement");
  });
  it("repair goes to garage", () => {
    const r = routeClaim(TERMS, FACTS, "repair");
    expect(r.route).toBe("garage");
    expect(r.reason.length).toBeGreaterThan(0);
  });
  it("unknown request goes to garage with a note", () => {
    const r = routeClaim(TERMS, FACTS, "unknown");
    expect(r.route).toBe("garage");
    expect(r.handlerNotes).toHaveLength(1);
  });
  it("notes a missing accident date, and still routes", () => {
    const r = routeClaim(TERMS, withFacts({ date: null }), "car-destroyed");
    expect(r.route).toBe("total-loss");
    expect(r.handlerNotes[0]).toContain("not confirmed");
  });
  it("notes a date outside the policy period (both edges inside)", () => {
    const out = (d: string) =>
      routeClaim(TERMS, withFacts({ date: d }), "repair").handlerNotes;
    expect(out("2025-12-31")).toHaveLength(1);
    expect(out("2027-01-01")).toHaveLength(1);
    expect(out("2026-01-01")).toEqual([]);
    expect(out("2026-12-31")).toEqual([]);
  });
});

describe("missingPhotos", () => {
  it("lists all six in the fixed order when none are present", () => {
    expect(missingPhotos(FACTS)).toEqual([
      "front", "rear", "left", "right", "damage-close-up", "odometer"]);
    expect(missingPhotos(FACTS)).toEqual([...PHOTO_ANGLES]);
  });
  it("drops present angles and keeps the order", () => {
    const f = withFacts({ photos: { rear: true, right: true } });
    expect(missingPhotos(f)).toEqual(
      ["front", "left", "damage-close-up", "odometer"]);
  });
  it("treats false as missing and all present as empty", () => {
    expect(missingPhotos(withFacts({ photos: { front: false } })))
      .toContain("front");
    const all = Object.fromEntries(PHOTO_ANGLES.map((a) => [a, true]));
    expect(missingPhotos(withFacts({ photos: all }))).toEqual([]);
  });
});

describe("garage milestones", () => {
  it("has the five steps in order", () => {
    expect(MILESTONES).toEqual([
      "surveyor-inspection", "repair-order", "parts-ordered",
      "in-repair", "ready-for-collection"]);
  });
  it("allows only the next step", () => {
    expect(allowedMoves(null)).toEqual(["surveyor-inspection"]);
    expect(allowedMoves("repair-order")).toEqual(["parts-ordered"]);
    expect(allowedMoves("ready-for-collection")).toEqual([]);
  });
  it("refuses skips, repeats and going back", () => {
    expect(canMove(null, "parts-ordered")).toBe(false);
    expect(canMove("in-repair", "in-repair")).toBe(false);
    expect(canMove("in-repair", "repair-order")).toBe(false);
    expect(() => moveTo("in-repair", "surveyor-inspection"))
      .toThrow(MotorClaimError);
  });
  it("walks the whole path with a client message at each step", () => {
    let s = null as ReturnType<typeof moveTo>["state"] | null;
    for (const step of MILESTONES) {
      const m = moveTo(s, step);
      expect(m.message).toBe(clientMessage(step));
      expect(m.message.length).toBeGreaterThan(10);
      s = m.state;
    }
    expect(s).toBe("ready-for-collection");
  });
  it("uses no forbidden words in messages", () => {
    for (const step of MILESTONES) {
      expect(clientMessage(step).toLowerCase()).not.toContain("approved");
    }
  });
});
