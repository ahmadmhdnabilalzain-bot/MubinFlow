/* CD2: the claims desk and the claims' own pages tell one story. */
import { describe, expect, it } from "vitest";
import { FAULT_DEMO_NOTE, FAULT_LABELS } from "../../src/motorclaims";
import {
  deskBook, BROKER_NOW,
} from "../../src/broker-claimdesk/source";
import { deskNow } from "../../src/broker-claimdesk/clock";
import { rowOf, rowsOf } from "../../src/broker-claimdesk/rows";
import { sentStatusOf, withSent } from "../../src/broker-claimdesk/sent";
import {
  DESK_INITIAL, reduceDesk, type DeskSlice, type Dispatch,
} from "../../src/broker-claimdesk/state";
import { storyClaims } from "../../src/broker-claimdesk/story";
import { targetsFor } from "../../src/broker-claimdesk/targets";
import { diffDays } from "../../../../packages/demo-data/src/broker/dates";

const book = deskBook();
const NOW = deskNow(BROKER_NOW, 0);
const claim = (no: number) => book.claims.find((c) =>
  c.claimNo === `CLM-2026-${String(no).padStart(4, "0")}`)!;
const dispatch = (claimId: string): Dispatch => ({ by: "emp-001",
  role: "gm", at: "2026-10-27T10:05", claimId, to: "x", subject: "s",
  attached: [], missing: [] });

describe("a claim started on the intake reaches the desk", () => {
  const policy = book.policies.find((p) => p.kind === "motor_comprehensive")
    ?? book.policies.find((p) => p.kind.startsWith("motor"))!;
  const mine = { "mc-1": { id: "mc-1", claimNo: "MC-0001",
    policyId: policy.id, submittedOn: "2026-10-27" } };

  it("is a desk row, ours to send, beside the data set's own", () => {
    const extra = storyClaims(book, mine);
    const rows = rowsOf(book, DESK_INITIAL, NOW, extra);
    expect(rows).toHaveLength(book.claims.length + 1);
    const r = rows.find((x) => x.claim.claimNo === "MC-0001")!;
    expect(r.stage.step).toBe("send");
    expect(r.claim.status).toBe("submitted");
  });

  it("can be sent: it then waits on the insurer, timed", () => {
    const [c] = storyClaims(book, mine);
    const story: DeskSlice = { ...DESK_INITIAL, bcdDispatches: {
      [c!.id]: dispatch(c!.id) } };
    const r = rowOf(book, c!, story, NOW);
    expect(r.stage.step).toBe("register");
    expect(r.timer).not.toBeNull();
  });

  it("a draft that is not submitted is not a desk claim", () => {
    expect(storyClaims(book, { "mc-1": { ...mine["mc-1"],
      submittedOn: null } })).toEqual([]);
  });
});

describe("a send from the desk writes the claim's own status", () => {
  it("motor: sent-to-insurer; medical: sent-to-tpa", () => {
    expect(sentStatusOf("motor")).toBe("sent-to-insurer");
    expect(sentStatusOf("pre_auth")).toBe("sent-to-tpa");
    expect(sentStatusOf("medical_reimbursement")).toBe("sent-to-tpa");
  });

  it("the dispatch stores the status, and undo takes it back", () => {
    const med = claim(27);
    const s = reduceDesk(DESK_INITIAL, { type: "broker-claimdesk-dispatch",
      dispatch: dispatch(med.id), status: sentStatusOf(med.kind) });
    expect(s.bcdSent[med.id]?.status).toBe("sent-to-tpa");
    const back = reduceDesk(s, { type: "broker-claimdesk-undispatch",
      claimId: med.id });
    expect(back.bcdSent).toEqual({});
  });

  it("the claim reads as sent on every page that reads withSent", () => {
    const med = claim(27);
    const mot = claim(11);
    expect(med.status).toBe("received");
    let s: DeskSlice = DESK_INITIAL;
    for (const c of [med, mot]) {
      s = reduceDesk(s, { type: "broker-claimdesk-dispatch",
        dispatch: dispatch(c.id), status: sentStatusOf(c.kind) });
    }
    const out = withSent(book.claims, s.bcdSent);
    const a = out.find((c) => c.id === med.id)!;
    const b = out.find((c) => c.id === mot.id)!;
    expect(a.status).toBe("sent-to-tpa");
    expect(b.status).toBe("sent-to-insurer");
    expect(a.history.at(-1)?.at).toBe("2026-10-27T10:05");
    expect(out).toHaveLength(book.claims.length);
    // Claims that were not sent are the very same objects.
    const other = book.claims.find((c) => c.id !== med.id
      && c.id !== mot.id)!;
    expect(out.find((c) => c.id === other.id)).toBe(other);
  });

  it("a claim already past the send keeps its own status", () => {
    const far = book.claims.find((c) => c.status === "paid")!;
    const out = withSent([far], { [far.id]: { by: "x", role: "gm",
      at: "2026-10-27T10:05", status: "sent-to-insurer" } });
    expect(out[0]).toBe(far);
  });
});

describe("the follow-up target is the insurer's setting", () => {
  it("the register hours after a send are the settings' hours", () => {
    const toSend = book.claims.filter((c) =>
      rowOf(book, c, DESK_INITIAL, NOW).stage.step === "send");
    expect(toSend.length).toBeGreaterThan(3);
    for (const c of toSend) {
      const story: DeskSlice = { ...DESK_INITIAL, bcdDispatches: {
        [c.id]: dispatch(c.id) } };
      const r = rowOf(book, c, story, NOW);
      const set = book.claimSettings.find((x) =>
        x.insurerId === c.insurerId);
      const want = set?.hoursToRegister
        ?? targetsFor(c.insurerId).registerHours;
      expect(r.timer?.hours).toBe(want);
      expect(targetsFor(c.insurerId, {}, book.claimSettings)
        .registerHours).toBe(want);
    }
  });

  it("settings without the data set would disagree for some insurer", () => {
    // The reason every reader passes book.claimSettings.
    const differ = book.claimSettings.some((x) =>
      targetsFor(x.insurerId).registerHours !== x.hoursToRegister);
    expect(differ).toBe(true);
  });
});

describe("medical follow-ups count in days from the last step", () => {
  it("every open medical claim's last step is within two weeks", () => {
    const open = book.claims.filter((c) => c.kind !== "motor"
      && !["paid", "declined", "authorised", "closed"].includes(c.status));
    expect(open.length).toBeGreaterThan(5);
    for (const c of open) {
      const last = c.history.at(-1)!.at.slice(0, 10);
      expect(diffDays(last, BROKER_NOW.slice(0, 10))).toBeLessThanOrEqual(
        14);
      expect(c.filedOn <= last).toBe(true);
    }
  });
});

describe("fault colour wording", () => {
  it("is plain demo wording with no placeholder text", () => {
    for (const r of FAULT_LABELS) {
      expect(r.meaning).not.toMatch(/placeholder|owner/i);
    }
    expect(FAULT_LABELS.map((r) => r.meaning)).toEqual([
      "the other driver was at fault", "our client was at fault",
      "fault shared or not yet known"]);
    expect(FAULT_DEMO_NOTE).toBe(
      "Demo: as written on the sample police report");
  });
});
