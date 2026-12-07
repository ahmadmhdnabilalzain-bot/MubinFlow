import { describe, expect, it } from "vitest";
import { CLIENT_WORD, STAFF_WORD } from "../../src/broker-claim-words";
import { deskNow } from "../../src/broker-claimdesk/clock";
import { countsOf, rowsOf } from "../../src/broker-claimdesk/rows";
import { sendPress } from "../../src/broker-claimdesk/send";
import { BROKER_NOW, deskBook } from "../../src/broker-claimdesk/source";
import { deskRowsOf } from "../../src/broker-claimdesk/world";
import {
  claimsWithMotor, storedClaims,
} from "../../src/broker-clients/motor";
import { withLiveClaims } from "../../src/broker-client/live";
import { clientView } from "../../src/broker-client/scope";
import { medicalClaimRows } from "../../src/broker-medical-claims/source";
import { claimsWithSteps } from "../../src/broker-medical-claims/state";
import {
  baseCase, buildBrokerBook, link,
} from "../../src/broker-motorclaims/source";
import { withMotorSent } from "../../src/broker-motorclaims/sent";
import { factsOf } from "../../src/home/broker/facts";
import { deskToCall } from "../../src/home/broker/model";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";

/**
 * CD3: one status for a claim after a send from the desk, on every page
 * that shows it (list, desk row, Client 360, client app), and one
 * "past the target" figure on Home and the desk.
 */
const book = deskBook();
const NOW = deskNow(BROKER_NOW, 0);
const AT = "2026-10-27T10:05";
const claim = (no: number) => book.claims.find((c) =>
  c.claimNo === `CLM-2026-${String(no).padStart(4, "0")}`)!;
const run = (s: DemoState, list: readonly Action[]): DemoState =>
  list.reduce((x, a) => reduce(x, a), s);

const press = (s: DemoState, id: string) => {
  const c = book.claims.find((x) => x.id === id)!;
  const row = rowsOf(book, s, NOW).find((r) => r.claim.id === id)!;
  return sendPress(book, s, row.claim, { by: "Test", role: "gm", at: AT,
    claimId: c.id, to: "Desk", subject: "S", attached: [], missing: [] },
  "en");
};

/** What every reader says of one claim, as a state code. */
function readers(s: DemoState, id: string) {
  const c = book.claims.find((x) => x.id === id)!;
  const scope = new Set([c.clientId]);
  const steps = claimsWithSteps(book.claims, s);
  const moved = storedClaims(book, scope, s).moved[id];
  const view = clientView(withLiveClaims(book, s), c.clientId);
  return {
    list: c.kind === "motor"
      ? withMotorSent(book.claims, s.brokerMc.cases)
        .find((x) => x.id === id)!.status
      : medicalClaimRows(book, [], s.brokerMedical)
        .find((r) => r.id === id)!.status,
    desk: rowsOf(book, s, NOW).find((r) => r.claim.id === id)!.stage.state,
    client360: moved ?? steps.find((x) => x.id === id)!.status,
    app: view.claims.find((x) => x.id === id)!.status,
  };
}

describe.each([
  ["medical", 27, "sent-to-tpa"],
  ["motor", 11, "sent-to-insurer"],
] as const)("a %s claim sent from the desk", (_kind, no, sent) => {
  const c = claim(no);
  const before = c.status;

  it("reads the same word on every page, and goes back on undo", () => {
    const p = press(INITIAL, c.id);
    const s = run(INITIAL, p.actions);
    const r = readers(s, c.id);
    for (const [where, st] of Object.entries(r)) {
      expect(st, where).toBe(sent);
    }
    expect(STAFF_WORD[r.list]).toBe(STAFF_WORD[sent]);
    expect(CLIENT_WORD[r.app]).toBe(CLIENT_WORD[sent]);
    // The desk reads it as sent: nothing is left to send.
    const row = rowsOf(book, s, NOW).find((x) => x.claim.id === c.id)!;
    expect(row.stage.step).toBe("register");

    const back = run(s, p.undo);
    const b = readers(back, c.id);
    for (const [where, st] of Object.entries(b)) {
      expect(st, where).toBe(before);
    }
    expect(back.bcdDispatches[c.id]).toBeUndefined();
    expect(back.brokerMedical[c.id]).toBeUndefined();
    expect(back.brokerMc.cases[c.id]).toBeUndefined();
  });

  it("no second source: nothing is written to the old overlay", () => {
    const s = run(INITIAL, press(INITIAL, c.id).actions);
    expect(s.bcdSent).toEqual({});
  });
});

describe("taking a send back", () => {
  it("keeps a motor record the handler already had", () => {
    const c = claim(11);
    const mc = buildBrokerBook();
    const l = link(mc, c.policyId, c)!;
    const had = { ...baseCase(l)!, tick: 3 };
    let s = reduce(INITIAL, { type: "brokermc-step", step: "request",
      next: had, what: "w" });
    const p = press(s, c.id);
    s = run(s, p.actions);
    expect(s.brokerMc.cases[c.id]?.sent).toBe(AT);
    expect(s.brokerMc.cases[c.id]?.fromSend).toBeUndefined();
    s = run(s, p.undo);
    expect(s.brokerMc.cases[c.id]?.sent).toBeUndefined();
    expect(s.brokerMc.cases[c.id]?.tick).toBe(3);
  });

  it("a record the send made goes again, and a later step keeps it", () => {
    const c = claim(11);
    const p = press(INITIAL, c.id);
    const made = run(INITIAL, p.actions);
    expect(made.brokerMc.cases[c.id]?.fromSend).toBe(true);
    const mc = made.brokerMc.cases[c.id]!;
    const moved = reduce(made, { type: "brokermc-step", step: "request",
      next: { ...mc, tick: mc.tick + 1 }, what: "w" });
    expect(moved.brokerMc.cases[c.id]?.fromSend).toBeUndefined();
    // A stale undo after a later step changes nothing.
    expect(run(moved, p.undo).brokerMc.cases[c.id]?.sent).toBe(AT);
  });

  it("a later step on the claim is not undone by a stale undo", () => {
    const med = claim(27);
    const p = press(INITIAL, med.id);
    let s = run(INITIAL, p.actions);
    s = reduce(s, { type: "broker-medical-step", claimId: med.id,
      step: { from: "sent-to-tpa", status: "tpa-reviewing", by: "T",
        role: "gm", at: "2026-10-27T11:00", note: "n" } });
    const after = run(s, p.undo);
    expect(readers(after, med.id).list).toBe("tpa-reviewing");
  });

  it("a medical claim already moved on is not sent again", () => {
    const med = claim(27);
    const p = press(INITIAL, med.id);
    const s = run(INITIAL, p.actions);
    expect(run(s, p.actions).brokerMedical[med.id]).toHaveLength(1);
  });
});

describe("one figure for claims past the target", () => {
  const home = (s: DemoState) => {
    const f = factsOf(s);
    return f.motorLate + f.medicalLate;
  };
  const desk = (s: DemoState) => countsOf(deskRowsOf(s, NOW)).red;

  it("Home and the desk's To call agree at the start", () => {
    expect(home(INITIAL)).toBe(desk(INITIAL));
    expect(home(INITIAL)).toBeGreaterThan(0);
  });

  it("they agree after a call is logged on a late claim", () => {
    const red = deskRowsOf(INITIAL, NOW).find((r) => r.health === "red")!;
    const step = red.stage.step === "second" ? "second" : "register";
    const s = reduce(INITIAL, { type: "broker-claimdesk-call", call: {
      by: "Test", role: "gm", at: AT, claimId: red.claim.id, step,
      note: "Called" } });
    expect(desk(s)).toBe(desk(INITIAL) - 1);
    expect(home(s)).toBe(desk(s));
  });

  it("they agree after a medical step the desk also reads", () => {
    const red = deskRowsOf(INITIAL, NOW).find((r) =>
      r.health === "red" && r.claim.kind !== "motor"
      && r.stage.step === "register")!;
    const s = reduce(INITIAL, { type: "broker-medical-step",
      claimId: red.claim.id, step: { from: red.claim.status as never,
        status: "tpa-reviewing", by: "T", role: "gm", at: AT,
        note: "n" } });
    expect(home(s)).toBe(desk(s));
  });

  it("the motor and medical parts are the desk's split", () => {
    const t = deskToCall(deskRowsOf(INITIAL, NOW));
    const f = factsOf(INITIAL);
    expect([f.motorLate, f.medicalLate]).toEqual([t.motor, t.medical]);
  });
});

describe("the client app's claims read the motor store", () => {
  it("claimsWithMotor leaves unknown claims as the same objects", () => {
    const out = claimsWithMotor(book, INITIAL);
    expect(out.every((c, i) => c === book.claims[i])).toBe(true);
  });
});
