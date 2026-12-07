import { enabled, resolveSector, SECTOR_PROFILES } from "@payroll/tenant";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { describe, expect, it } from "vitest";
import reimburseModule from "../../src/broker-motorclaims/reimburse/module";
import totalLossModule from "../../src/broker-motorclaims/total-loss/module";
import { reimbAudit } from "../../src/broker-motorclaims/reimburse/audit";
import { motorCase, type LoadedIn }
  from "../../src/broker-motorclaims/reimburse/case";
import { baseCase, link } from "../../src/broker-motorclaims/source";
import { packetDoc } from "../../src/broker-motorclaims/reimburse/packet";
import {
  caseOf, packetRef, reduceReimb, REIMB_INITIAL, type ReimbAction,
  type ReimbSlice,
} from "../../src/broker-motorclaims/reimburse/state";
import { tlAudit } from "../../src/broker-motorclaims/total-loss/audit";
import {
  buildSettlement, figures, replacementLead,
} from "../../src/broker-motorclaims/total-loss/settle";
import {
  reduceTl, replacementLeads, TL_INITIAL, tlCaseOf, type TlAction,
  type TlSlice,
} from "../../src/broker-motorclaims/total-loss/state";
import {
  REIMB_NEXT, reimbState, reimbWaiting,
} from "../../src/broker-motorclaims/reimburse/status";
import { EN } from "../../src/broker-motorclaims/reimburse/words";
import { TL_NEXT, tlWaiting }
  from "../../src/broker-motorclaims/total-loss/status";
import { tlState } from "../../src/broker-motorclaims/total-loss/state";
import { REIMBURSEMENT_DOCS } from "../../src/motorclaims";

const book = buildBrokerBook();
const TODAY = book.today;
const motor = book.claims.filter((c) => c.kind === "motor");
/** The claim page's own loaded value, built by W13a's source file. */
const loadedOf = (claimId: string): LoadedIn => {
  const claim = book.claims.find((c) => c.id === claimId)!;
  const linked = link(book, claim.policyId, claim)!;
  return { linked, c: baseCase(linked)! };
};
const caseOf1 = (i = 0) => motorCase(loadedOf(motor[i]!.id), TODAY);
const stamp = { by: "emp-1", role: "employee" as const,
  on: TODAY };
const ctx = { who: "A handler",
  make: (action: string, area: string, subject: unknown, summary: string) =>
    ({ action, area, subject, summary }) } as never;

describe("a motor case from the claim page", () => {
  it("every motor claim of the data set maps to a case", () => {
    expect(motor.length).toBeGreaterThan(0);
    for (const c of motor) {
      const l = loadedOf(c.id);
      const k = motorCase(l, TODAY);
      expect(k.id).toBe(c.id);
      expect(k.claimNo).toBe(c.claimNo);
      expect(k.terms).toBe(l.linked.terms);
      expect(k.claimed).toBe(c.claimedFils);
      expect(k.lossDate).toBe(c.incidentOn);
      expect(k.claimsDesk).toBe(`${l.linked.insurerName} claims desk`);
    }
  });

  it("a claim started in intake has no claimed amount yet", () => {
    const l = loadedOf(motor[0]!.id);
    const k = motorCase({ linked: { ...l.linked, claim: null },
      c: { ...l.c, report: { date: "2026-10-20" } } }, TODAY);
    expect(k.claimed).toBeNull();
    expect(k.summary).toBeNull();
    expect(k.lossDate).toBe("2026-10-20");
    expect(motorCase({ linked: { ...l.linked, claim: null },
      c: { ...l.c, report: null } }, TODAY).lossDate).toBeNull();
  });

  it("vehicle age is whole years from the model year to today", () => {
    const k = caseOf1();
    expect(k.ageYears).toBe(Number(TODAY.slice(0, 4)) - k.vehicle!.year);
  });

  it("a vehicle newer than today counts as age 0; none as 0", () => {
    const l = loadedOf(motor[0]!.id);
    expect(motorCase(l, "2000-01-01").ageYears).toBe(0);
    expect(motorCase({ ...l, linked: { ...l.linked, vehicle: null } },
      TODAY).ageYears).toBe(0);
  });
});

describe("the reimbursement slice", () => {
  const run = (...as: ReimbAction[]): ReimbSlice =>
    as.reduce((s, a) => reduceReimb(s, a), REIMB_INITIAL);
  const doc = (key: (typeof REIMBURSEMENT_DOCS)[number]["key"],
    present = true): ReimbAction =>
    ({ type: "broker-reimb-doc", claimId: "clm-1", key, present, stamp });

  it("starts empty", () => {
    expect(caseOf(REIMB_INITIAL, "clm-1")).toMatchObject({
      agreement: null, docs: {}, submitted: null, sends: 0 });
  });

  it("marks a document in and out, per claim", () => {
    const s = run(doc("police-report"), doc("tax-invoices"),
      doc("police-report", false));
    expect(caseOf(s, "clm-1").docs).toEqual({ "police-report": false,
      "tax-invoices": true });
    expect(caseOf(s, "clm-2").docs).toEqual({});
  });

  it("records the agreement answer", () => {
    const s = run({ type: "broker-reimb-agreement", claimId: "clm-1",
      value: true, stamp });
    expect(caseOf(s, "clm-1").agreement).toBe(true);
  });

  it("submits once; the second submit changes nothing", () => {
    const sub = { ...stamp, ref: "PKT-0001-01" };
    const s1 = run({ type: "broker-reimb-submit", claimId: "clm-1",
      submission: sub });
    const s2 = reduceReimb(s1, { type: "broker-reimb-submit",
      claimId: "clm-1", submission: { ...sub, ref: "PKT-0001-02" } });
    expect(s2).toBe(s1);
    expect(caseOf(s1, "clm-1").submitted?.ref).toBe("PKT-0001-01");
    expect(caseOf(s1, "clm-1").sends).toBe(1);
  });

  it("taking it back frees the next packet reference", () => {
    const s = run(
      { type: "broker-reimb-submit", claimId: "clm-1",
        submission: { ...stamp, ref: "PKT-0001-01" } },
      { type: "broker-reimb-unsubmit", claimId: "clm-1", stamp });
    expect(caseOf(s, "clm-1").submitted).toBeNull();
    expect(packetRef("CLM-2026-0001", caseOf(s, "clm-1").sends))
      .toBe("PKT-0001-02");
  });

  it("an unsubmit with nothing submitted changes nothing", () => {
    const s = run();
    expect(reduceReimb(s, { type: "broker-reimb-unsubmit",
      claimId: "clm-1", stamp })).toBe(s);
  });

  it("the tracking reference is the claim number and a count", () => {
    expect(packetRef("CLM-2026-0014", 0)).toBe("PKT-0014-01");
    expect(packetRef("CLM-2026-0014", 11)).toBe("PKT-0014-12");
  });

  it("every action writes an audit line with no amount", () => {
    const acts: ReimbAction[] = [
      { type: "broker-reimb-agreement", claimId: "c", value: false, stamp },
      doc("iban-certificate"), doc("iban-certificate", false),
      { type: "broker-reimb-submit", claimId: "c",
        submission: { ...stamp, ref: "PKT-0001-01" } },
      { type: "broker-reimb-unsubmit", claimId: "c", stamp }];
    const codes = new Set<string>();
    for (const a of acts) {
      const e = reimbAudit(a, ctx) as unknown as { action: string;
        summary: string };
      expect(e.action.startsWith("people.broker-reimb-")).toBe(true);
      expect(e.summary.startsWith("A handler ")).toBe(true);
      expect(e.summary).not.toMatch(/AED|\d,\d{3}/);
      codes.add(e.action);
    }
    expect(codes.size).toBe(5);
  });
});

describe("the packet", () => {
  it("lists every document with its state and the tracking reference",
    () => {
      const k = caseOf1();
      const doc = packetDoc(k, { "police-report": true }, true,
        "PKT-0001-01", TODAY);
      expect(doc.reference).toBe("PKT-0001-01");
      expect(doc.subtitle).toContain("SAMPLE - fictional");
      const table = doc.sections.find((s) => s.table)!.table!;
      expect(table.rows).toHaveLength(REIMBURSEMENT_DOCS.length);
      expect(table.rows[0]).toEqual(["Police accident report",
        "Included"]);
      expect(table.rows.filter((r) => r[1] === "Missing")).toHaveLength(5);
      const kvs = doc.sections[0]!.kvs!;
      expect(kvs.find(([l]) => l === "Claim")![1]).toBe(k.claimNo);
      expect(kvs.find(([l]) => l === "Claimed")![1])
        .toEqual({ fils: k.claimed });
      expect(JSON.stringify(doc, (_, v) => typeof v === "bigint"
        ? String(v) : v)).not.toMatch(/approved/i);
    });
});

describe("the total loss figures", () => {
  it("shows every step, in fils, and the payout is the last step", () => {
    const k = caseOf1();
    const f = figures(k, TODAY);
    const [value, dep, excess, out] = f.payout.steps;
    expect(value!.amount).toBe(k.terms.insuredValue);
    expect(dep!.amount).toBeLessThanOrEqual(0n);
    expect(excess!.amount).toBe(-k.terms.excess);
    expect(out!.amount).toBe(f.payout.payout);
    expect(value!.amount + dep!.amount + excess!.amount)
      .toBe(f.payout.floored ? value!.amount + dep!.amount
        + excess!.amount : out!.amount);
  });

  it("unused premium is within the premium and counts today as used",
    () => {
      const k = caseOf1();
      const f = figures(k, TODAY);
      expect(f.unused.amount).toBeGreaterThanOrEqual(0n);
      expect(f.unused.amount).toBeLessThanOrEqual(k.terms.premium);
      expect(f.unused.usedDays + f.unused.unusedDays)
        .toBe(f.unused.totalDays);
    });

  it("the settlement keeps the money and a high priority lead", () => {
    const k = caseOf1();
    const s = buildSettlement(k, stamp, "transfer");
    const f = figures(k, stamp.on);
    expect(s.payout).toBe(f.payout.payout);
    expect(s.unusedPremium).toBe(f.unused.amount);
    expect(s.refund).toBe("transfer");
    expect(s.lead).toEqual(replacementLead(k, stamp.on));
    expect(s.lead.priority).toBe("high");
    expect(s.lead.id).toBe(`broker-lead-${k.id}`);
    expect(s.lead.clientId).toBe(k.client.id);
  });
});

describe("the total loss slice", () => {
  const k = caseOf1();
  const run = (...as: TlAction[]): TlSlice =>
    as.reduce((s, a) => reduceTl(s, a), TL_INITIAL);
  const settle: TlAction = { type: "broker-tl-settle",
    claimId: k.id, settlement: buildSettlement(k, stamp, "refund") };

  it("starts not financed-asked, with the refund as the default", () => {
    expect(tlCaseOf(TL_INITIAL, "c")).toMatchObject({ financed: null,
      refund: "refund", settled: null });
  });

  it("records the answers and the documents", () => {
    const s = run(
      { type: "broker-tl-financed", claimId: "c", value: true, stamp },
      { type: "broker-tl-doc", claimId: "c", key: "spare-keys",
        present: true, stamp },
      { type: "broker-tl-refund", claimId: "c", value: "transfer",
        stamp });
    expect(tlCaseOf(s, "c")).toMatchObject({ financed: true,
      docs: { "spare-keys": true }, refund: "transfer" });
  });

  it("a settled case is locked until it is taken back", () => {
    const s = run(settle);
    const again = reduceTl(s, { type: "broker-tl-doc",
      claimId: k.id, key: "spare-keys", present: true, stamp });
    expect(again).toBe(s);
    expect(reduceTl(s, settle)).toBe(s);
    const back = reduceTl(s, { type: "broker-tl-unsettle",
      claimId: k.id, stamp });
    expect(tlCaseOf(back, k.id).settled).toBeNull();
  });

  it("lists the leads of settled cases only, in claim order", () => {
    expect(replacementLeads(TL_INITIAL)).toEqual([]);
    const k2 = caseOf1(1);
    const s = run(
      { type: "broker-tl-settle", claimId: k2.id,
        settlement: buildSettlement(k2, stamp, "refund") },
      settle,
      { type: "broker-tl-doc", claimId: "other", key: "spare-keys",
        present: true, stamp });
    expect(replacementLeads(s).map((l) => l.sourceClaimId))
      .toEqual([k.id, k2.id].sort());
  });

  it("every action writes an audit line with no amount", () => {
    const acts: TlAction[] = [
      { type: "broker-tl-financed", claimId: "c", value: false, stamp },
      { type: "broker-tl-doc", claimId: "c", key: "finance-clearance",
        present: true, stamp },
      { type: "broker-tl-doc", claimId: "c",
        key: "cancellation-or-transfer", present: false, stamp },
      { type: "broker-tl-refund", claimId: "c", value: "refund", stamp },
      { ...settle, claimId: "c" },
      { type: "broker-tl-unsettle", claimId: "c", stamp }];
    const codes = new Set<string>();
    for (const a of acts) {
      const e = tlAudit(a, ctx) as unknown as { action: string;
        summary: string };
      expect(e.action).toMatch(/^(people|pay)\.broker-total-loss-/);
      expect(e.summary).not.toMatch(/AED|\d,\d{3}/);
      codes.add(e.action);
    }
    expect(codes.size).toBe(6);
  });
});

describe("the sector gate", () => {
  const manifests = [reimburseModule, totalLossModule];
  const onFor = (sector: (typeof SECTOR_PROFILES)[number]): string[] =>
    manifests.filter((m) => enabled(resolveSector(sector), m.id,
      manifests)).map((m) => m.id);

  it("is on for the broker only", () => {
    expect(onFor("broker")).toEqual([
      "broker-motorclaims-reimburse", "broker-motorclaims-total-loss"]);
    for (const s of SECTOR_PROFILES.filter((p) => p !== "broker")) {
      expect(onFor(s), s).toEqual([]);
    }
  });
});

describe("states in the shared broker vocabulary", () => {
  const all = Object.fromEntries(REIMBURSEMENT_DOCS.map((d) =>
    [d.key, true]));
  const sub = { ...stamp, ref: "PKT-0001-01" };
  const reply = (state: "insurer-reviewing" | "paid" | "declined")
    : ReimbAction => ({ type: "broker-reimb-reply", claimId: "c",
    answer: { ...stamp, state } });
  const send = (s: ReimbSlice): ReimbSlice => reduceReimb(s, {
    type: "broker-reimb-submit", claimId: "c", submission: sub });
  const docsIn = (): ReimbSlice => REIMBURSEMENT_DOCS.reduce((s, d) =>
    reduceReimb(s, { type: "broker-reimb-doc", claimId: "c", key: d.key,
      present: true, stamp }), REIMB_INITIAL);

  it("goes documents needed, complete, packet sent, then the answer",
    () => {
      expect(reimbState(caseOf(REIMB_INITIAL, "c")))
        .toBe("documents-needed");
      expect(reimbState(caseOf(docsIn(), "c"))).toBe("documents-complete");
      const sent = send(docsIn());
      expect(reimbState(caseOf(sent, "c"))).toBe("packet-sent");
      for (const st of ["insurer-reviewing", "paid", "declined"] as const) {
        expect(reimbState(caseOf(reduceReimb(sent, reply(st)), "c")))
          .toBe(st);
      }
      expect(all["police-report"]).toBe(true);
    });

  it("an answer before the packet is sent changes nothing", () => {
    const s = docsIn();
    expect(reduceReimb(s, reply("paid"))).toBe(s);
  });

  it("taking the packet back clears the answer too", () => {
    const back = reduceReimb(reduceReimb(send(docsIn()), reply("declined")),
      { type: "broker-reimb-unsubmit", claimId: "c", stamp });
    expect(caseOf(back, "c").reply).toBeNull();
    expect(reimbState(caseOf(back, "c"))).toBe("documents-complete");
  });

  it("a sent packet never reads as paid or complete", () => {
    expect(reimbState(caseOf(send(docsIn()), "c"))).not.toBe("paid");
    expect(EN["rb.state.packet-sent"]).toBe("Packet sent");
    expect(EN["rb.next.packet-sent"]).toContain("Waiting for the insurer");
  });

  it("lists what waits for the claims officer, not the insurer", () => {
    const sent = send(docsIn());
    const s = { brokerReimb: { ...sent.brokerReimb,
      d: { ...caseOf(REIMB_INITIAL, "d") },
      e: caseOf(reduceReimb(send(docsIn()), reply("declined")), "c") } };
    const mine = reimbWaiting(s, "employee");
    expect(mine.map((w) => [w.claimId, w.state])).toEqual([
      ["d", "documents-needed"], ["e", "declined"]]);
    expect(mine[0]!.line).toBe(EN[REIMB_NEXT["documents-needed"].key]);
    expect(reimbWaiting(s, "insurer").map((w) => w.claimId))
      .toEqual(["c"]);
    expect(reimbWaiting(REIMB_INITIAL, "employee")).toEqual([]);
  });

  it("the audit line of an answer says it is simulated", () => {
    const e = reimbAudit(reply("paid"), ctx) as unknown as {
      summary: string };
    expect(e.summary).toContain("(simulated)");
  });

  it("a total loss goes valuation, checklist, settled, closed", () => {
    const k = caseOf1();
    let s: TlSlice = TL_INITIAL;
    expect(tlState(tlCaseOf(s, "c"))).toBe("valuation");
    s = reduceTl(s, { type: "broker-tl-financed", claimId: "c",
      value: false, stamp });
    expect(tlState(tlCaseOf(s, "c"))).toBe("checklist");
    s = reduceTl(s, { type: "broker-tl-settle", claimId: "c",
      settlement: buildSettlement(k, stamp, "refund") });
    expect(tlState(tlCaseOf(s, "c"))).toBe("settled");
    expect(tlWaiting(s, "employee").map((w) => w.state))
      .toEqual(["settled"]);
    const closed = reduceTl(s, { type: "broker-tl-close", claimId: "c",
      stamp });
    expect(tlState(tlCaseOf(closed, "c"))).toBe("closed");
    expect(tlWaiting(closed, "employee")).toEqual([]);
    // Closed: it cannot be taken back or closed again.
    expect(reduceTl(closed, { type: "broker-tl-unsettle", claimId: "c",
      stamp })).toBe(closed);
    expect(reduceTl(closed, { type: "broker-tl-close", claimId: "c",
      stamp })).toBe(closed);
    expect(EN[TL_NEXT.closed.key]).toBe("The claim is closed.");
  });

  it("closing needs a settlement first", () => {
    expect(reduceTl(TL_INITIAL, { type: "broker-tl-close", claimId: "c",
      stamp })).toBe(TL_INITIAL);
  });
});
