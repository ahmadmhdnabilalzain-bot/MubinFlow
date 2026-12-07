import { describe, expect, it } from "vitest";
import {
  addPhoto, advance, allConfirmed, chooseGarage, chooseSlot, confirmField,
  newCase, readReport, removePhoto, requestTruck, setRequest, submit,
  submitBlockers, timeAt,
} from "../../src/broker-motorclaims/flow";
import { garagesNear } from "../../src/broker-motorclaims/source";
import { PHOTO_ANGLES } from "../../src/motorclaims";
import type { McCase } from "../../src/broker-motorclaims/state";
import { book, motorPolicy } from "./broker-motorclaims-fixtures";

const REPORT = { date: "2026-10-20", reportNumber: "DEMO-AR-2026-9001",
  plate: "DX A 1234", fault: "green" as const };

function ready(): McCase {
  let c = newCase("mc-1", "MC-0001", "pol");
  c = setRequest(c, "repair").next;
  c = readReport(c, REPORT).next;
  for (const f of ["date", "reportNumber", "plate", "fault"] as const) {
    c = confirmField(c, f).next;
  }
  for (const a of PHOTO_ANGLES) c = addPhoto(c, a).next;
  return c;
}

describe("intake steps", () => {
  it("a new claim has nothing done and cannot be submitted", () => {
    const c = newCase("mc-1", "MC-0001", "pol");
    expect(submitBlockers(c)).toEqual(["Read the police report",
      "6 photos still missing", "Say what the client asks for"]);
  });

  it("each field is confirmed on its own", () => {
    let c = readReport(newCase("a", "A", "p"), REPORT).next;
    expect(allConfirmed(c)).toBe(false);
    c = confirmField(c, "date").next;
    expect(c.confirmed).toEqual({ date: true });
    expect(submitBlockers(c)).toContain("Confirm every field of the report");
  });

  it("cannot confirm a field before the report is read", () => {
    expect(() => confirmField(newCase("a", "A", "p"), "plate")).toThrow();
  });

  it("reading again clears the confirmations", () => {
    let c = readReport(newCase("a", "A", "p"), REPORT).next;
    c = confirmField(c, "plate").next;
    expect(readReport(c, REPORT).next.confirmed).toEqual({});
  });

  it("photos carry a time, and removing one lists it missing again", () => {
    let c = addPhoto(newCase("a", "A", "p"), "front").next;
    expect(c.photos.front).toBe(timeAt(0));
    c = removePhoto(c, "front").next;
    expect(c.photos.front).toBeUndefined();
  });

  it("times are deterministic: nine o'clock plus seven minutes a step",
    () => {
      expect(timeAt(0)).toBe("09:00");
      expect(timeAt(1)).toBe("09:07");
      expect(timeAt(9)).toBe("10:03");
    });

  it("a finished intake has no blockers", () => {
    expect(submitBlockers(ready())).toEqual([]);
  });
});

describe("submit and the garage steps", () => {
  const b = book();
  const l = b.linked(motorPolicy().id);
  const terms = l.terms;

  it("refuses an unfinished claim", () => {
    expect(() => submit(newCase("a", "A", "p"), terms, "2026-10-27",
      "Client")).toThrow(/Cannot submit/);
  });

  it("routes a repair request to the garage and tells the client", () => {
    const r = submit(ready(), terms, "2026-10-27", "Client");
    expect(r.next.route).toBe("garage");
    expect(r.next.submittedOn).toBe("2026-10-27");
    expect(r.next.outbox.map((m) => m.channel)).toEqual(["whatsapp"]);
  });

  it("a destroyed car routes to total loss, a paid repair to cash", () => {
    const c = ready();
    expect(submit(setRequest(c, "car-destroyed").next, terms, "d",
      "C").next.route).toBe("total-loss");
    const cash = { ...terms, cashSettlementAllowed: true };
    expect(submit(setRequest(c, "paid-already").next, cash, "d", "C")
      .next.route).toBe("reimbursement");
  });

  it("garages come nearest first and match the policy tier", () => {
    const near = garagesNear(b, l);
    expect(near.length).toBeGreaterThan(0);
    expect(near.map((g) => g.distanceKm))
      .toEqual([...near.map((g) => g.distanceKm)].sort((a, b) => a - b));
    expect(near.every((g) => g.agency
      === (l.terms.repairType === "agency"))).toBe(true);
    expect(near.every((g) => g.insurerId === l.policy.insurerId))
      .toBe(true);
    expect(near.every((g) => g.emirate === l.client.emirate)).toBe(true);
  });

  it("choosing a garage notifies garage, insurer and client", () => {
    const g = garagesNear(b, l)[0]!;
    const c = submit(ready(), terms, "d", "Client").next;
    const r = chooseGarage(c, g, "Insurer", "Client").next;
    expect(r.garageId).toBe(g.id);
    expect(r.outbox.slice(-3).map((m) => m.channel))
      .toEqual(["garage", "insurer", "whatsapp"]);
    expect(requestTruck(r, g, "Insurer").next.truckAt).not.toBeNull();
    expect(chooseSlot(r, g, "2026-10-28", "09:00", "Insurer").next.slot)
      .toEqual({ on: "2026-10-28", time: "09:00" });
  });

  it("the tracker moves one step at a time, only after a garage", () => {
    const g = garagesNear(b, l)[0]!;
    let c = submit(ready(), terms, "d", "Client").next;
    expect(() => advance(c, "surveyor-inspection", "Client")).toThrow();
    c = chooseGarage(c, g, "I", "Client").next;
    expect(() => advance(c, "in-repair", "Client")).toThrow();
    c = advance(c, "surveyor-inspection", "Client").next;
    expect(c.milestone).toBe("surveyor-inspection");
    expect(c.outbox.at(-1)?.channel).toBe("whatsapp");
    expect(() => advance(c, "surveyor-inspection", "Client")).toThrow();
  });
});
