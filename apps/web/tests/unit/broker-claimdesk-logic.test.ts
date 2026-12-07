import { describe, expect, it } from "vitest";
import { deskBook } from "../../src/broker-claimdesk/source";
import {
  deskNow, DESK_HOUR, instantMs, msToInstant,
} from "../../src/broker-claimdesk/clock";
import {
  attachmentsFor, missingOf, notificationFor, recipientOf,
} from "../../src/broker-claimdesk/dispatch";
import { followUpFor } from "../../src/broker-claimdesk/followup";
import { inboxView, seededInbox }
  from "../../src/broker-claimdesk/inbox";
import { countsOf, rowOf, rowsOf }
  from "../../src/broker-claimdesk/rows";
import {
  healthOf, stageOf, stepHours, timerOf,
} from "../../src/broker-claimdesk/stage";
import {
  DESK_INITIAL, type DeskSlice,
} from "../../src/broker-claimdesk/state";
import {
  FALLBACK_TARGETS, targetsFor, validHours,
} from "../../src/broker-claimdesk/targets";

const book = deskBook();
const NOW = deskNow(book.today, 0);
const claim = (no: number) => book.claims.find((c) =>
  c.claimNo === `CLM-2026-${String(no).padStart(4, "0")}`)!;
const story = (over: Partial<DeskSlice> = {}): DeskSlice =>
  ({ ...DESK_INITIAL, ...over });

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

  it("the desk's now is the demo day at the desk hour, plus the visit", () => {
    expect(msToInstant(NOW)).toBe(`${book.today}T${DESK_HOUR}`);
    expect(deskNow(book.today, 3_600_000)).toBe(NOW + 3_600_000);
    expect(deskNow(book.today, -5)).toBe(NOW);
  });

  it("rejects a text that is not an instant", () => {
    expect(() => instantMs("2026-10-27Tnoon")).toThrow();
  });
});

describe("targets", () => {
  it("each insurer of the panel has its own defaults", () => {
    for (const i of book.insurers) {
      expect(targetsFor(i.id).registerHours).toBeGreaterThan(0);
    }
    expect(targetsFor("ins-mizan").registerHours).toBe(12);
  });

  it("an unknown insurer falls back, and saved changes win", () => {
    expect(targetsFor("nobody")).toEqual(FALLBACK_TARGETS);
    expect(targetsFor("ins-najma", { "ins-najma": { registerHours: 6 } })
      .registerHours).toBe(6);
    expect(targetsFor("ins-najma", { "ins-najma": { registerHours: 6 } })
      .repairOrderHours).toBe(48);
  });

  it("a target is whole hours from 1 to 336", () => {
    expect([0, 1, 336, 337, 1.5, NaN].map(validHours)).toEqual(
      [false, true, true, false, false, false]);
  });
});

describe("stage", () => {
  it("a claim not yet sent is ours to send, with no timer", () => {
    const c = claim(2);
    expect(c.status).toBe("reported");
    const st = stageOf(c, null);
    expect(st.step).toBe("send");
    expect(timerOf(c.kind, st, targetsFor(c.insurerId), NOW)).toBeNull();
  });

  it("a dispatch starts the insurer's register timer at that moment", () => {
    const c = claim(2);
    const st = stageOf(c, "2026-10-27T09:00");
    expect(st.step).toBe("register");
    expect(st.status).toBe("submitted");
    const t = timerOf(c.kind, st, targetsFor(c.insurerId), NOW)!;
    expect(t.hours).toBe(12);
    expect(t.dueAt).toBe(instantMs("2026-10-27T21:00"));
    expect(t.late).toBe(false);
  });

  it("the target passes only strictly after it falls due", () => {
    const c = claim(2);
    const st = stageOf(c, "2026-10-27T05:00");
    const due = timerOf(c.kind, st, targetsFor(c.insurerId), NOW)!.dueAt;
    expect(due).toBe(instantMs("2026-10-27T17:00"));
    expect(timerOf(c.kind, st, targetsFor(c.insurerId), due)!.late)
      .toBe(false);
    expect(timerOf(c.kind, st, targetsFor(c.insurerId), due + 1)!.late)
      .toBe(true);
  });

  it("papers the insurer waits for are ours, with no timer", () => {
    expect(stageOf(claim(19), null).step).toBe("ours");
    expect(stageOf(claim(29), null).step).toBe("ours");
  });

  it("finished claims have nothing to time", () => {
    for (const n of [1, 4, 10, 15, 31]) {
      expect(stageOf(claim(n), null).step).toBe("done");
    }
  });

  it("an insurer reviewing a motor claim owes a repair order", () => {
    const c = claim(11);
    const st = stageOf(c, null);
    expect(st.step).toBe("second");
    expect(stepHours(c.kind, st.step, targetsFor(c.insurerId))).toBe(48);
  });

  it("a medical claim in review owes a decision, a pre-auth an answer",
    () => {
      const t = targetsFor("ins-hayat");
      expect(stepHours("medical_reimbursement", "second", t)).toBe(48);
      expect(stepHours("pre_auth", "second", t)).toBe(48);
      expect(stepHours("motor", "second", t)).toBe(48);
      expect(stepHours("motor", "ours", t)).toBeNull();
    });

  it("red until a call is logged after the target passed", () => {
    const c = claim(5);
    const st = stageOf(c, null);
    const t = timerOf(c.kind, st, targetsFor(c.insurerId), NOW)!;
    expect(t.late).toBe(true);
    expect(healthOf(t, null, NOW)).toBe("red");
    expect(healthOf(t, t.dueAt - 1, NOW)).toBe("red");
    expect(healthOf(t, t.dueAt + 1, NOW)).toBe("called");
    expect(healthOf(null, null, NOW)).toBe("none");
  });
});

describe("rows", () => {
  const rows = rowsOf(book, DESK_INITIAL, NOW);

  it("covers every motor and medical claim, in claim order", () => {
    expect(rows).toHaveLength(book.claims.length);
    const refs = rows.map((r) => r.claim.claimNo);
    expect([...refs].sort()).toEqual(refs);
  });

  it("the counts add up from the rows", () => {
    const c = countsOf(rows);
    expect(c.open).toBe(rows.filter((r) => r.stage.step !== "done")
      .length);
    expect(c.red).toBe(rows.filter((r) => r.health === "red").length);
    expect(c.toSend).toBe(2);
    expect(c.followUpsDue).toBe(c.red);
  });

  it("medical claims go to the health administrator, motor to the insurer",
    () => {
      const med = rowOf(book, claim(20), DESK_INITIAL, NOW);
      expect(med.deskName).toBe(recipientOf(book, claim(20),
        med.insurer).name);
      expect(med.deskName).toMatch(/Demo/);
      expect(rowOf(book, claim(5), DESK_INITIAL, NOW).deskName)
        .toBe("Sadaf Demo Assurance");
    });

  it("sending moves a claim from ours to the insurer's turn", () => {
    const sent = story({ bcdDispatches: { [claim(2).id]: {
      claimId: claim(2).id, to: "x", subject: "s", attached: [],
      missing: [], by: "emp", role: "gm", at: "2026-10-27T16:00" } } });
    expect(rowOf(book, claim(2), DESK_INITIAL, NOW).stage.step)
      .toBe("send");
    const after = rowOf(book, claim(2), sent, NOW);
    expect(after.stage.step).toBe("register");
    expect(after.health).toBe("ok");
  });

  it("a follow-up is remembered for the step it was sent on", () => {
    const c = claim(5);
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
    const c = claim(5);
    expect(rowOf(book, c, DESK_INITIAL, NOW).health).toBe("red");
    const longer = story({ bcdTargets: { [c.insurerId]:
      { registerHours: 336 } } });
    expect(rowOf(book, c, longer, NOW).health).toBe("ok");
  });
});

describe("dispatch", () => {
  const client = (id: string) => book.clients.find((c) => c.id === id)!;
  const policy = (id: string) => book.policies.find((p) => p.id === id)!;

  it("a motor notification carries the police report, licence, " +
    "registration card and photos", () => {
    const c = claim(3);
    const a = attachmentsFor(c, policy(c.policyId), book.documents);
    expect(a.map((x) => x.id)).toEqual(["police", "licence",
      "registration", "photos"]);
  });

  it("a claim just reported has no police report or photos yet", () => {
    const c = claim(2);
    const a = attachmentsFor(c, policy(c.policyId), book.documents);
    expect(missingOf(a).map((x) => x.id)).toEqual(
      expect.arrayContaining(["police", "photos"]));
  });

  it("the template names the reference, the policy and what is missing",
    () => {
      const c = claim(2);
      const p = policy(c.policyId);
      const ins = book.insurers.find((i) => i.id === c.insurerId)!;
      const a = attachmentsFor(c, p, book.documents);
      const n = notificationFor(book, c, p, client(c.clientId), ins,
        "Sahra Demo Insurance Brokers", a);
      expect(n.subject).toBe(`Claim notification ${c.claimNo}: ${
        p.policyNo}`);
      expect(n.body).toContain(c.claimNo);
      expect(n.body).toContain("Still to follow:");
      expect(n.body).toContain("Please quote the claim reference");
      expect(n.to.email).toBe(ins.claimsContact.email);
      expect(n.cc).toBeUndefined();
    });

  it("a medical notification goes to the administrator and copies the " +
    "insurer", () => {
    const c = claim(20);
    const p = policy(c.policyId);
    const ins = book.insurers.find((i) => i.id === c.insurerId)!;
    const n = notificationFor(book, c, p, client(c.clientId), ins, "B",
      attachmentsFor(c, p, book.documents));
    const tpa = book.tpas.find((t) => t.id === c.tpaId)!;
    expect(n.to.email).toBe(tpa.contact.email);
    expect(n.cc).toBe(ins.claimsContact.email);
  });

  it("every name and address in a notification is fictional", () => {
    for (const c of book.claims) {
      const p = policy(c.policyId);
      const ins = book.insurers.find((i) => i.id === c.insurerId)!;
      const n = notificationFor(book, c, p, client(c.clientId), ins, "B",
        attachmentsFor(c, p, book.documents));
      expect(recipientOf(book, c, ins).name).toMatch(/Demo/);
      expect(n.body).not.toMatch(/approved/i);
    }
  });
});

describe("follow-up wording", () => {
  it("motor uses the motor logic's words, medical has its own", () => {
    expect(followUpFor(claim(5), "Sadaf Demo Assurance", "register"))
      .toContain("registering claim CLM-2026-0005");
    expect(followUpFor(claim(11), "Ofuq Demo Insurance", "second"))
      .toContain("issuing the repair order for claim CLM-2026-0011");
    expect(followUpFor(claim(20), "Qamar Demo Care Services", "register"))
      .toContain("registering claim CLM-2026-0020");
    expect(followUpFor(claim(26), "Sahl Demo Claims Management", "second"))
      .toContain("the decision on pre-authorisation request " +
        "CLM-2026-0026");
  });

  it("is polite, and never says a deadline is promised", () => {
    const t = followUpFor(claim(5), "Sadaf Demo Assurance", "register");
    expect(t).toMatch(/gentle reminder/);
    expect(t).toMatch(/please/i);
    expect(t).not.toMatch(/overdue|breach|penalt|fine/i);
  });
});

describe("claims inbox", () => {
  const items = seededInbox(book);

  it("is the same on every build", () => {
    expect(seededInbox(deskBook()).map((i) => i.id)).toEqual(
      items.map((i) => i.id));
  });

  it("matches replies by reference, in the subject or the body", () => {
    const v = inboxView(items, book.claims, {});
    expect(v.matched.length).toBeGreaterThan(0);
    for (const m of v.matched) {
      const c = book.claims.find((x) => x.id === m.claimId)!;
      expect(`${m.item.subject} ${m.item.body}`).toContain(c.claimNo);
      expect(m.how).toBe("reference");
    }
    expect(v.matched.some((m) => !m.item.subject.includes(
      book.claims.find((x) => x.id === m.claimId)!.claimNo))).toBe(true);
  });

  it("leaves four replies to file: none, several, closed, general", () => {
    const v = inboxView(items, book.claims, {});
    expect(v.toFile.map((i) => i.id).sort()).toEqual(["in-extra-1",
      "in-extra-2", "in-extra-3", "in-extra-4"]);
    expect(v.matched.length + v.toFile.length).toBe(items.length);
  });

  it("a reply filed by hand moves from to-file to its claim", () => {
    const c = claim(6);
    const v = inboxView(items, book.claims, { "in-extra-1": c.id });
    expect(v.toFile.map((i) => i.id)).not.toContain("in-extra-1");
    expect(v.matched.find((m) => m.item.id === "in-extra-1"))
      .toMatchObject({ claimId: c.id, how: "filed" });
  });

  it("newest first, and senders are the fictional contacts", () => {
    const times = items.map((i) => instantMs(i.receivedAt));
    expect([...times].sort((a, b) => b - a)).toEqual(times);
    const known = new Set([...book.insurers.map((i) =>
      i.claimsContact.email), ...book.tpas.map((t) => t.contact.email)]);
    for (const i of items) expect(known.has(i.from)).toBe(true);
  });
});
