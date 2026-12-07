import { describe, expect, it } from "vitest";
import { policyBanner } from "../../src/motorclaims";
import {
  baseCase, excessOf, isMotor, link, motorClaims, termsOf,
} from "../../src/broker-motorclaims/source";
import { book, motorPolicy } from "./broker-motorclaims-fixtures";

describe("mapping the data set", () => {
  it("every motor claim links to a motor policy, client and vehicle", () => {
    const b = book();
    const claims = motorClaims(b);
    expect(claims.length).toBeGreaterThan(5);
    for (const c of claims) {
      const l = link(b, c.policyId, c)!;
      expect(isMotor(l.policy)).toBe(true);
      expect(l.vehicle).not.toBeNull();
    }
  });

  it("a medical policy is not a motor policy to link", () => {
    const b = book();
    const med = b.policies.find((p) => !isMotor(p))!;
    expect(link(b, med.id, null)).toBeNull();
  });

  it("the excess is read from the policy and the terms are stable", () => {
    const p = motorPolicy();
    expect(excessOf(p)).toBe(50000n);
    expect(termsOf(p)).toEqual(termsOf(p));
    expect(termsOf(p).excess).toBe(50000n);
  });

  it("the rules banner follows the fault the handler confirmed", () => {
    const t = termsOf(motorPolicy());
    expect(policyBanner(t, "red").excess.applies).toBe("yes");
    expect(policyBanner(t, "green").excess.applies).toBe("no");
    expect(policyBanner(t, null).excess.applies).toBe("to-confirm");
  });

  it("open claims start unread; handled claims start submitted", () => {
    const b = book();
    const open = motorClaims(b).find((c) => c.status === "reported")!;
    const done = motorClaims(b).find((c) => c.status === "accepted")!;
    const o = baseCase(link(b, open.policyId, open)!)!;
    expect(o.report).toBeNull();
    expect(o.route).toBeNull();
    const d = baseCase(link(b, done.policyId, done)!)!;
    expect(d.route).toBe("garage");
    expect(d.milestone).toBe("repair-order");
    expect(Object.keys(d.photos)).toHaveLength(6);
  });
});
