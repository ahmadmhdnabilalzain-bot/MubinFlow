import { describe, expect, it } from "vitest";
import {
  deskBook, BROKER_NOW, motorClaimsPastTarget,
} from "../../src/broker-claimdesk/source";
import {
  deskNow, instantMs, msToInstant,
} from "../../src/broker-claimdesk/clock";
import {
  attachmentsFor, missingOf, notificationFor, recipientOf,
} from "../../src/broker-claimdesk/dispatch";
import { followUpFor } from "../../src/broker-claimdesk/followup";
import { inboxItems, inboxView }
  from "../../src/broker-claimdesk/inbox";
import { countsOf, rowOf, rowsOf, waitingFor }
  from "../../src/broker-claimdesk/rows";
import {
  healthOf, stageOf, stateWord, stepHours, timerOf,
} from "../../src/broker-claimdesk/stage";
import {
  DESK_INITIAL, type DeskSlice,
} from "../../src/broker-claimdesk/state";
import {
  defaultTargets, FALLBACK_TARGETS, targetsFor, validHours,
} from "../../src/broker-claimdesk/targets";

const book = deskBook();
const NOW = deskNow(BROKER_NOW, 0);
const claim = (no: number) => book.claims.find((c) =>
  c.claimNo === `CLM-2026-${String(no).padStart(4, "0")}`)!;
const story = (over: Partial<DeskSlice> = {}): DeskSlice =>
  ({ ...DESK_INITIAL, ...over });
const tg = (insurerId: string, over = {}) =>
  targetsFor(insurerId, over, book.claimSettings);

describe("clock", () => {
  it("round-trips an instant through epoch milliseconds", () => {
    expect(msToInstant(instantMs("2026-10-26T14:21"))).toBe(
      "2026-10-26T14:21");
    expect(msToInstant(instantMs("2026-10-27T00:00"))).toBe(
      "2026-10-27T00:00");
  });

  it("is four hours ahead of UTC, all year", () => {
    expect(instantMs("2026-10-27T04:00")).toBe(Date.UTC(2026, 9, 27));
    expect(instantMs("2026-01-15T04:00")).toBe(Date.UTC(2026, 0, 15));
  });

  it("the desk's now is the data set's demo clock, plus the visit", () => {
    expect(msToInstant(NOW)).toBe(BROKER_NOW);
    expect(deskNow(BROKER_NOW, 3_600_000)).toBe(NOW + 3_600_000);
    expect(deskNow(BROKER_NOW, -5)).toBe(NOW);
  });

  it("rejects a text that is not an instant", () => {
    expect(() => instantMs("2026-10-27Tnoon")).toThrow();
  });
});

describe("targets", () => {
  it("the motor targets are the data set's, per insurer", () => {
    for (const s of book.claimSettings) {
      const t = defaultTargets(s.insurerId, book.claimSettings);
      expect(t.registerHours).toBe(s.hoursToRegister);
      expect(t.repairOrderHours).toBe(s.hoursToIssueRepairOrder);
    }
    expect(tg("ins-wahat").registerHours).toBe(48);
  });

  it("an insurer with no motor targets falls back; medical is ours", () => {
    expect(tg("ins-hayat").registerHours).toBe(
      FALLBACK_TARGETS.registerHours);
    expect(tg("ins-hayat").medicalDecisionHours).toBe(48);
    expect(tg("nobody")).toEqual(FALLBACK_TARGETS);
  });

  it("saved changes win, field by field", () => {
    const over = { "ins-najma": { registerHours: 6 } };
    expect(tg("ins-najma", over).registerHours).toBe(6);
    expect(tg("ins-najma", over).repairOrderHours).toBe(48);
  });

  it("a target is whole hours from 1 to 336", () => {
    expect([0, 1, 336, 337, 1.5, NaN].map(validHours)).toEqual(
      [false, true, true, false, false, false]);
  });
});

describe("stage", () => {
  const T = (n: number) => tg(claim(n).insurerId);

  it("a claim not yet sent is ours to send, with no timer", () => {
    for (const n of [11, 17, 19, 27, 33]) {
      const c = claim(n);
      const st = stageOf(c, null);
      expect(st.step, c.claimNo).toBe("send");
      expect(timerOf(c.kind, st, T(n), NOW)).toBeNull();
    }
  });

  it("a dispatch starts the insurer's register timer at that moment",
    () => {
      const c = claim(11);
      const st = stageOf(c, "2026-10-27T08:00");
      expect(st.step).toBe("register");
      expect(st.state).toBe("sent-to-insurer");
      const t = timerOf(c.kind, st, T(11), NOW)!;
      expect(t.hours).toBe(48);
      expect(t.dueAt).toBe(instantMs("2026-10-29T08:00"));
      expect(t.late).toBe(false);
    });

  it("a medical claim sent goes to the administrator's register step",
    () => {
      const st = stageOf(claim(27), "2026-10-27T08:00");
      expect(st.state).toBe("sent-to-tpa");
      expect(st.step).toBe("register");
    });

  it("the target passes only strictly after it falls due", () => {
    const c = claim(10);
    const st = stageOf(c, null);
    expect(st.state).toBe("sent-to-insurer");
    const due = timerOf(c.kind, st, T(10), NOW)!.dueAt;
    expect(timerOf(c.kind, st, T(10), due)!.late).toBe(false);
    expect(timerOf(c.kind, st, T(10), due + 1)!.late).toBe(true);
  });

  it("papers the insurer waits for are ours, with no timer", () => {
    for (const n of [18, 22, 30, 41]) {
      expect(stageOf(claim(n), null).step).toBe("ours");
    }
  });

  it("finished claims have nothing to time", () => {
    for (const n of [1, 12, 14, 21, 29, 36, 38, 40]) {
      expect(stageOf(claim(n), null).step).toBe("done");
    }
  });

  it("work under way with a garage or the insurer has no target", () => {
    for (const n of [4, 5, 7, 8, 15, 16, 23, 25]) {
      const st = stageOf(claim(n), null);
      expect(st.step, claim(n).claimNo).toBe("other");
      expect(timerOf(claim(n).kind, st, T(n), NOW)).toBeNull();
    }
  });

  it("a garage claim awaits its repair order from when it was registered",
    () => {
      const c = claim(9);
      expect(c.status).toBe("surveyor-inspection");
      const st = stageOf(c, null);
      expect(st.step).toBe("second");
      expect(st.startedAt).toBe(instantMs(c.history.find((h) =>
        h.status === "registered")!.at));
      expect(stepHours(c.kind, st.step, T(9))).toBe(72);
    });

  it("a medical claim in review owes a decision, a pre-auth an answer",
    () => {
      const t = tg("ins-hayat");
      expect(stepHours("medical_reimbursement", "second", t)).toBe(48);
      expect(stepHours("pre_auth", "second", t)).toBe(48);
      expect(stepHours("motor", "second", t)).toBe(48);
      expect(stepHours("motor", "ours", t)).toBeNull();
      expect(stageOf(claim(26), null).step).toBe("second");
      expect(stageOf(claim(37), null).step).toBe("second");
    });

  it("red until a call is logged after the target passed", () => {
    const c = claim(10);
    const st = stageOf(c, null);
    const t = timerOf(c.kind, st, T(10), NOW)!;
    expect(t.late).toBe(true);
    expect(healthOf(t, null, NOW)).toBe("red");
    expect(healthOf(t, t.dueAt - 1, NOW)).toBe("red");
    expect(healthOf(t, t.dueAt + 1, NOW)).toBe("called");
    expect(healthOf(null, null, NOW)).toBe("none");
  });

  it("says a state in words", () => {
    expect(stateWord("sent-to-insurer")).toBe("Sent to insurer");
    expect(stateWord("tpa-reviewing")).toBe("Tpa reviewing");
  });
});

describe("rows", () => {
  const rows = rowsOf(book, DESK_INITIAL, NOW);

  it("covers every motor and medical claim, in claim order", () => {
    expect(rows).toHaveLength(book.claims.length);
    expect(rows).toHaveLength(43);
    const refs = rows.map((r) => r.claim.claimNo);
    expect([...refs].sort()).toEqual(refs);
  });

  it("the counts are the data's story today", () => {
    expect(countsOf(rows)).toEqual({ open: 28, toSend: 7, waiting: 17,
      red: 7, followUpsDue: 7 });
  });

  it("the motor claims past target are the ones the data set names",
    () => {
      const mine = rows.filter((r) => r.claim.kind === "motor"
        && r.health === "red").map((r) => r.claim.id).sort();
      const theirs = motorClaimsPastTarget(book.claims, book.claimSettings)
        .map((x) => x.claimId).sort();
      expect(mine).toEqual(theirs);
      expect(mine).toEqual(["clm-009", "clm-010"]);
    });

  it("medical claims go to the health administrator, motor to the insurer",
    () => {
      const med = rowOf(book, claim(28), DESK_INITIAL, NOW);
      expect(med.deskName).toBe(recipientOf(book, claim(28),
        med.insurer).name);
      expect(med.deskName).toMatch(/Demo/);
      expect(rowOf(book, claim(9), DESK_INITIAL, NOW).deskName)
        .toBe("Wahat Demo Takaful");
    });

  it("sending moves a claim from ours to the insurer's turn", () => {
    const c = claim(11);
    const sent = story({ bcdDispatches: { [c.id]: {
      claimId: c.id, to: "x", subject: "s", attached: [],
      missing: [], by: "emp", role: "gm", at: "2026-10-27T09:00" } } });
    expect(rowOf(book, c, DESK_INITIAL, NOW).stage.step).toBe("send");
    const after = rowOf(book, c, sent, NOW);
    expect(after.stage.step).toBe("register");
    expect(after.health).toBe("ok");
  });

  it("a follow-up is remembered for the step it was sent on", () => {
    const c = claim(10);
    const fu = story({ bcdFollowUps: [{ id: 1, claimId: c.id,
      step: "register", to: "x", text: "t", by: "e", role: "gm",
      at: "2026-10-27T10:00" }] });
    expect(rowOf(book, c, fu, NOW).followedUp).toBe(true);
    const other = story({ bcdFollowUps: [{ id: 1, claimId: c.id,
      step: "second", to: "x", text: "t", by: "e", role: "gm",
      at: "2026-10-27T10:00" }] });
    expect(rowOf(book, c, other, NOW).followedUp).toBe(false);
  });

  it("a saved target can take a red claim back to on time", () => {
    const c = claim(10);
    expect(rowOf(book, c, DESK_INITIAL, NOW).health).toBe("red");
    const longer = story({ bcdTargets: { [c.insurerId]:
      { registerHours: 336 } } });
    expect(rowOf(book, c, longer, NOW).health).toBe("ok");
  });

  it("a call after the target passed turns red to called", () => {
    const c = claim(10);
    const called = story({ bcdCalls: [{ id: 1, claimId: c.id,
      step: "register", note: "n", by: "e", role: "gm",
      at: "2026-10-27T09:30" }] });
    expect(rowOf(book, c, called, NOW).health).toBe("called");
  });
});

describe("waiting for", () => {
  const w = (n: number) => waitingFor(rowOf(book, claim(n),
    DESK_INITIAL, NOW));
  it("names who each claim waits for", () => {
    expect([w(11), w(18), w(10), w(9), w(5), w(28), w(26), w(1)])
      .toEqual(["us", "us", "insurer", "insurer", "garage", "tpa", "tpa",
        "none"]);
  });
});

describe("dispatch", () => {
  const client = (id: string) => book.clients.find((c) => c.id === id)!;
  const policy = (id: string) => book.policies.find((p) => p.id === id)!;
  const insurer = (id: string) => book.insurers.find((i) => i.id === id)!;

  it("a motor notification carries the police report, licence, " +
    "registration card and photos", () => {
    const c = claim(9);
    const a = attachmentsFor(c, book.documents);
    expect(a.map((x) => x.id)).toEqual(["police", "licence",
      "registration", "photos"]);
    expect(missingOf(a)).toEqual([]);
  });

  it("a claim with photos still to take sends them as missing", () => {
    const c = claim(11);
    const a = attachmentsFor(c, book.documents);
    const m = missingOf(a);
    expect(m.map((x) => x.id)).toEqual(["photos"]);
    expect(m[0]!.label).toMatch(/^Photos, \d of 6 guided shots$/);
  });

  it("the template names the reference, the policy and what is missing",
    () => {
      const c = claim(11);
      const p = policy(c.policyId);
      const ins = insurer(c.insurerId);
      const a = attachmentsFor(c, book.documents);
      const n = notificationFor(book, c, p, client(c.clientId), ins,
        "Sahra Demo Insurance Brokers", a);
      expect(n.subject).toBe(`Claim notification ${c.claimNo}: ${
        p.policyNo}`);
      expect(n.body).toContain(c.claimNo);
      expect(n.body).toContain(`Police report no.: ${
        c.motor!.police.reportNo}`);
      expect(n.body).toContain("Still to follow:");
      expect(n.body).toContain("Please quote the claim reference");
      expect(n.to.email).toBe(ins.claimsContact.email);
      expect(n.cc).toBeUndefined();
    });

  it("the notification says nothing of what the fault colour means",
    () => {
      const c = claim(11);
      const n = notificationFor(book, c, policy(c.policyId),
        client(c.clientId), insurer(c.insurerId), "B",
        attachmentsFor(c, book.documents));
      expect(n.body).not.toMatch(/green|red|white|at fault|slip/i);
    });

  it("a medical notification goes to the administrator and copies the " +
    "insurer", () => {
    const c = claim(27);
    const p = policy(c.policyId);
    const ins = insurer(c.insurerId);
    const n = notificationFor(book, c, p, client(c.clientId), ins, "B",
      attachmentsFor(c, book.documents));
    const tpa = book.tpas.find((t) => t.id === c.tpaId)!;
    expect(n.to.email).toBe(tpa.contact.email);
    expect(n.cc).toBe(ins.claimsContact.email);
  });

  it("every name and address in a notification is fictional", () => {
    for (const c of book.claims) {
      const p = policy(c.policyId);
      const ins = insurer(c.insurerId);
      const n = notificationFor(book, c, p, client(c.clientId), ins, "B",
        attachmentsFor(c, book.documents));
      expect(recipientOf(book, c, ins).name).toMatch(/Demo/);
      expect(n.body).not.toMatch(/approved/i);
    }
  });
});

describe("follow-up wording", () => {
  it("motor uses the motor logic's words, medical has its own", () => {
    expect(followUpFor(claim(10), "Wahat Demo Takaful", "register"))
      .toContain("registering claim CLM-2026-0010");
    expect(followUpFor(claim(9), "Wahat Demo Takaful", "second"))
      .toContain("issuing the repair order for claim CLM-2026-0009");
    expect(followUpFor(claim(28), "Nabd Demo Health Administration",
      "register")).toContain("registering claim CLM-2026-0028");
    expect(followUpFor(claim(37), "Qamar Demo Care Services", "second"))
      .toContain("the decision on pre-authorisation request " +
        "CLM-2026-0037");
  });

  it("is polite, and never says a deadline is promised", () => {
    const t = followUpFor(claim(10), "Wahat Demo Takaful", "register");
    expect(t).toMatch(/gentle reminder/);
    expect(t).toMatch(/please/i);
    expect(t).not.toMatch(/overdue|breach|penalt|fine/i);
  });
});

describe("claims inbox", () => {
  const items = inboxItems(book);
  const view = inboxView(items, book.claims, {});

  it("is the data set's replies, newest first, from known desks", () => {
    expect(items).toHaveLength(book.insurerMessages.length);
    const times = items.map((i) => instantMs(i.receivedAt));
    expect([...times].sort((a, b) => b - a)).toEqual(times);
    const known = new Set(book.insurers.map((i) =>
      i.claimsContact.email));
    for (const i of items) expect(known.has(i.from)).toBe(true);
  });

  it("matches by reference exactly as the data set labels them", () => {
    for (const m of book.insurerMessages) {
      expect(view.matched.some((x) => x.item.id === m.id),
        m.id).toBe(m.status === "matched");
      expect(view.toFile.some((x) => x.id === m.id), m.id)
        .toBe(m.status === "to-file");
    }
    expect(view.toFile.map((i) => i.id).sort()).toEqual(
      ["imsg-038", "imsg-040", "imsg-042"]);
  });

  it("each matched reply names its claim in the subject or the body",
    () => {
      for (const m of view.matched) {
        const c = book.claims.find((x) => x.id === m.claimId)!;
        const text = `${m.item.subject} ${m.item.body}`;
        expect(text.includes(c.claimNo)
          || text.includes(c.motor?.insurerReference ?? "\u0000")).toBe(
          true);
        expect(m.how).toBe("reference");
      }
    });

  it("a reply filed by hand moves from to-file to its claim", () => {
    const c = claim(6);
    const v = inboxView(items, book.claims, { "imsg-038": c.id });
    expect(v.toFile.map((i) => i.id)).not.toContain("imsg-038");
    expect(v.matched.find((m) => m.item.id === "imsg-038"))
      .toMatchObject({ claimId: c.id, how: "filed" });
    expect(v.matched.length + v.toFile.length).toBe(items.length);
  });
});
