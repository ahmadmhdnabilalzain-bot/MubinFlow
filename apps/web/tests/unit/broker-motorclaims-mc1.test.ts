import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { storedClaims, leadsOf, type MotorSlices }
  from "../../src/broker-clients/motor";
import { scopeOf } from "../../src/broker-clients/model";
import {
  addPhoto, advance, chooseGarage, closeClaim, newCase, repairFinished,
  requestTruck, stampOf, timeAt,
} from "../../src/broker-motorclaims/flow";
import { pickRows, searchRows }
  from "../../src/broker-motorclaims/intake/pick";
import {
  BROKER_CLOCK, baseCase, claimablePolicies, garagesNear, link,
  motorClaims, buildBrokerBook,
} from "../../src/broker-motorclaims/source";
import { MILESTONES, PHOTO_ANGLES } from "../../src/motorclaims";
import type { McCase } from "../../src/broker-motorclaims/state";
import type { TlCase } from "../../src/broker-motorclaims/total-loss/state";

/**
 * MC1 fixes: a garage claim can be closed, the intake lists every
 * claimable policy, Client 360 reads the motor claims store, and no
 * stamp passes the demo clock.
 */
const book = buildBrokerBook();
const policy = claimablePolicies(book)[0]!;
const linked = link(book, policy.id, null)!;
const garage = garagesNear(book, linked)[0]!;

/** A garage claim at the last repair step. */
function finished(): McCase {
  let c: McCase = { ...newCase("mc-1", "MC-0001", policy.id, BROKER_CLOCK),
    route: "garage", submittedOn: book.today };
  c = chooseGarage(c, garage, linked.insurerName, "Client").next;
  for (const m of MILESTONES) c = advance(c, m, "Client").next;
  return c;
}

const slices = (cases: McCase[], tl: Record<string, TlCase> = {})
  : MotorSlices => ({
  brokerMc: { cases: Object.fromEntries(cases.map((c) => [c.id, c])),
    nextNo: cases.length + 1 },
  brokerTotalLoss: tl, brokerReimb: {} });

describe("closing a garage claim", () => {
  it("is offered only after ready for collection", () => {
    let c: McCase = { ...newCase("mc-1", "MC-0001", policy.id),
      route: "garage" };
    expect(() => closeClaim(c, book.today, "Client")).toThrow();
    c = chooseGarage(c, garage, linked.insurerName, "Client").next;
    c = advance(c, "surveyor-inspection", "Client").next;
    expect(repairFinished(c)).toBe(false);
    expect(() => closeClaim(c, book.today, "Client")).toThrow();
    expect(repairFinished(finished())).toBe(true);
  });

  it("stamps the day and a time, tells the client, and is final", () => {
    const f = finished();
    const s = closeClaim(f, book.today, "Dalia");
    expect(s.step).toBe("closed");
    expect(s.next.closed).toEqual({ on: book.today, at: stampOf(f) });
    expect(s.next.outbox.at(-1)).toMatchObject({ channel: "whatsapp",
      to: "Dalia", text: "Your claim MC-0001 is closed." });
    expect(() => closeClaim(s.next, book.today, "Dalia")).toThrow();
  });

  it("only a garage claim closes here", () => {
    const f = { ...finished(), route: "total-loss" as const };
    expect(() => closeClaim(f, book.today, "Client")).toThrow();
  });

  it("a seeded closed garage claim opens closed, with its own day", () => {
    const claim = motorClaims(book).find((c) => c.status === "closed"
      && c.motor?.route === "garage")!;
    const base = baseCase(link(book, claim.policyId, claim)!)!;
    const at = claim.history.find((h) => h.status === "closed")!.at;
    expect(base.closed).toEqual({ on: at.slice(0, 10),
      at: at.slice(11, 16) });
    const open = motorClaims(book).find((c) => c.status === "in-repair")!;
    expect(baseCase(link(book, open.policyId, open)!)!.closed).toBeNull();
  });
});

describe("stamps never pass the demo clock", () => {
  it("reads the clock from the data set", () => {
    expect(BROKER_CLOCK).toBe("10:00");
  });

  it("twenty steps stay at or before the clock and in order", () => {
    let c = newCase("mc-1", "MC-0001", policy.id, BROKER_CLOCK);
    const seen: string[] = [];
    for (let i = 0; i < 20; i++) {
      const a = PHOTO_ANGLES[i % PHOTO_ANGLES.length]!;
      seen.push(stampOf(c));
      c = addPhoto(c, a).next;
    }
    expect(seen.every((t) => t <= BROKER_CLOCK)).toBe(true);
    expect([...seen].sort()).toEqual(seen);
    expect(seen.at(-1)).toBe(BROKER_CLOCK);
  });

  it("photos and messages carry stamps at or before the clock", () => {
    const c = finished();
    for (const m of c.outbox) expect(m.at <= BROKER_CLOCK).toBe(true);
    const t = requestTruck(c, garage, "Insurer").next;
    expect(t.truckAt! <= BROKER_CLOCK).toBe(true);
    let p = newCase("mc-2", "MC-0002", policy.id, BROKER_CLOCK);
    for (const a of PHOTO_ANGLES) p = addPhoto(p, a).next;
    for (const at of Object.values(p.photos)) {
      expect(at <= BROKER_CLOCK).toBe(true);
    }
  });

  it("an early clock caps every stamp, a late one leaves the scale", () => {
    const early = newCase("a", "A", "p", "09:10");
    const far = { ...early, tick: 20 };
    expect(stampOf(far)).toBe("09:10");
    expect(stampOf({ ...early, tick: 0 })).toBe(timeAt(0));
    expect(stampOf({ ...early, clock: "23:00", tick: 9 })).toBe("10:03");
  });
});

describe("the intake lists every claimable policy", () => {
  const rows = pickRows(book, claimablePolicies(book));

  it("has one row per claimable policy, not twelve", () => {
    expect(rows).toHaveLength(claimablePolicies(book).length);
    expect(rows.length).toBeGreaterThan(12);
  });

  it("finds a policy by number, client and plate", () => {
    const hit = searchRows(rows, "OFQ-2026-00084M");
    expect(hit.map((r) => r.policyNo)).toEqual(["OFQ-2026-00084M"]);
    expect(searchRows(rows, "faisal barakat").some((r) =>
      r.policyNo === "OFQ-2026-00084M")).toBe(true);
    const r = rows.find((x) => x.plate !== "")!;
    expect(searchRows(rows, r.plate.toLowerCase())
      .some((x) => x.id === r.id)).toBe(true);
    expect(searchRows(rows, r.plate.replace(/ /g, ""))
      .some((x) => x.id === r.id)).toBe(true);
  });

  it("a blank search keeps all, a stranger finds none", () => {
    expect(searchRows(rows, "  ")).toHaveLength(rows.length);
    expect(searchRows(rows, "zzzz-no-such")).toEqual([]);
  });
});

describe("Client 360 reads the motor claims store", () => {
  const client = book.clients.find((c) => c.id === policy.clientId)!;
  const scope = new Set(scopeOf(book, client).map((x) => x.id));

  it("a claim started here shows with its state", () => {
    const c = { ...finished() };
    const got = storedClaims(book, scope, slices([c]));
    expect(got.added.map((x) => [x.claimNo, x.status])).toEqual([
      ["MC-0001", "ready-for-collection"]]);
    expect(got.added[0]!.href).toBe("#/broker-motorclaims/claims/mc-1");
    const closed = closeClaim(c, book.today, "x").next;
    expect(storedClaims(book, scope, slices([closed])).added[0]!.status)
      .toBe("closed");
  });

  it("an intake draft is started, a submitted one is submitted", () => {
    const draft = newCase("mc-1", "MC-0001", policy.id, BROKER_CLOCK);
    expect(storedClaims(book, scope, slices([draft])).added[0]!.status)
      .toBe("started");
    const sent = { ...draft, route: "garage" as const,
      submittedOn: book.today };
    expect(storedClaims(book, scope, slices([sent])).added[0]!.status)
      .toBe("submitted");
  });

  it("another client's claim is not listed", () => {
    const other = claimablePolicies(book).find((p) =>
      !scope.has(p.clientId))!;
    const c = newCase("mc-9", "MC-0009", other.id, BROKER_CLOCK);
    expect(storedClaims(book, scope, slices([c])).added).toEqual([]);
  });

  it("a data-set claim moved here shows the new state", () => {
    const claim = motorClaims(book).find((x) => x.status === "in-repair")!;
    const l = link(book, claim.policyId, claim)!;
    const own = new Set(scopeOf(book, l.client).map((x) => x.id));
    const moved = closeClaim(advance(baseCase(l)!, "ready-for-collection",
      "x").next, book.today, "x").next;
    const got = storedClaims(book, own, slices([moved]));
    expect(got.added).toEqual([]);
    expect(got.moved[claim.id]).toBe("closed");
    expect(storedClaims(book, own, slices([])).moved).toEqual({});
  });

  it("a settled total loss gives the replacement vehicle lead", () => {
    const lead = { id: "lead-1", clientId: client.id, vehicle: "Hyundai H1",
      priority: "high" as const, createdOn: book.today,
      sourceClaimId: "mc-1" };
    const tl: TlCase = { financed: false, docs: {}, refund: "refund",
      settled: { by: "x", role: "employee", on: book.today,
        payout: fils(1n), unusedPremium: fils(1n), refund: "refund", lead },
      closed: null };
    const s = slices([{ ...newCase("mc-1", "MC-0001", policy.id),
      route: "total-loss", submittedOn: book.today }], { "mc-1": tl });
    expect(leadsOf(s, scope)).toEqual([lead]);
    expect(storedClaims(book, scope, s).added[0]!.status).toBe("settled");
    expect(leadsOf(s, new Set(["cli-none"]))).toEqual([]);
  });
});
