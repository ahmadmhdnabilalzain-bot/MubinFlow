import { describe, expect, it } from "vitest";
import { policyBanner } from "../../src/motorclaims";
import {
  baseCase, claimablePolicies, claimsWaitingFor, garagesNear, link,
  milestoneOf,
  motorClaims, STATE_WORD,
} from "../../src/broker-motorclaims/source";
import { book, motorPolicy } from "./broker-motorclaims-fixtures";

describe("mapping the data set", () => {
  it("every motor claim links to terms, a client and a vehicle", () => {
    const b = book();
    const claims = motorClaims(b);
    expect(claims).toHaveLength(25);
    for (const c of claims) {
      const l = link(b, c.policyId, c)!;
      expect(l).not.toBeNull();
      expect(l.vehicle).not.toBeNull();
    }
  });

  it("a policy with no motor terms is not linked", () => {
    const b = book();
    const none = b.policies.find((p) => !b.motorTerms.some((t) =>
      t.policyId === p.id))!;
    expect(link(b, none.id, null)).toBeNull();
    // In force (BROKER-STATES): live or renewal-due; cover runs, and a
    // claim may be made, until the end date.
    expect(claimablePolicies(b).every((p) => p.status === "live" ||
      p.status === "renewal-due")).toBe(true);
  });

  it("the terms follow the data: excess, repair type, depreciation", () => {
    const b = book();
    const p = motorPolicy();
    const t = b.motorTerms.find((x) => x.policyId === p.id)!;
    const m = b.linked(p.id).terms;
    expect(m.excess).toBe(t.excessFils);
    expect(m.repairType).toBe(t.repairType);
    expect(m.excessAppliesWhenNotAtFault).toBe(t.excessAppliesWhen
      === "always");
    expect(m.depreciation[0]).toEqual({ fromAgeYears: 0, rateBps: 1000 });
    expect(m.depreciation.map((d) => d.fromAgeYears))
      .toEqual([0, 2, 3, 4, 6]);
  });

  it("the rules banner follows the fault the handler confirmed", () => {
    const t = { ...book().linked(motorPolicy().id).terms,
      excessAppliesWhenNotAtFault: false };
    expect(policyBanner(t, "red").excess.applies).toBe("yes");
    expect(policyBanner(t, "green").excess.applies).toBe("no");
    expect(policyBanner(t, null).excess.applies).toBe("to-confirm");
  });

  it("a claim in repair starts with its garage and tracker step", () => {
    const b = book();
    const c = motorClaims(b).find((x) => x.status === "in-repair")!;
    const w = baseCase(link(b, c.policyId, c)!)!;
    expect(w.route).toBe("garage");
    expect(w.milestone).toBe("in-repair");
    expect(w.garageId).toBe(c.motor!.garageId);
    expect(Object.keys(w.photos)).toHaveLength(6);
    expect(w.confirmed.fault).toBe(true);
  });

  it("claims on the other routes keep their route", () => {
    const b = book();
    const routes = new Set(motorClaims(b).map((c) => baseCase(link(b,
      c.policyId, c)!)!.route));
    expect(routes).toEqual(new Set(["garage", "reimbursement",
      "total-loss"]));
  });

  it("states have words, and only the repair states are milestones", () => {
    expect(STATE_WORD["sent-to-insurer"]).toBe("Sent to the insurer");
    expect(milestoneOf("repair-order-issued")).toBe("repair-order");
    expect(milestoneOf("registered")).toBeNull();
    expect(milestoneOf("paid")).toBeNull();
  });

  it("garages: the insurer's, in the client's emirate, nearest first",
    () => {
      const b = book();
      const l = b.linked(motorPolicy().id);
      const near = garagesNear(b, l);
      expect(near.length).toBeGreaterThanOrEqual(2);
      expect(near.map((g) => g.distanceKm))
        .toEqual([...near.map((g) => g.distanceKm)].sort((a, c) => a - c));
    });
});

describe("waiting for", () => {
  it("lists claims by who acts next, none for a finished claim", () => {
    const b = book();
    const mine = claimsWaitingFor(b, "employee");
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((c) => ["submitted", "received",
      "documents-complete", "checklist"].includes(c.status))).toBe(true);
    expect(claimsWaitingFor(b, "client").some((c) =>
      c.status === "closed")).toBe(false);
  });
});
