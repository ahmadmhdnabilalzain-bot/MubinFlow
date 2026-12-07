import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { BROKER_NOW } from "@payroll/demo-data/broker/types";
import { describe, expect, it } from "vitest";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { consentsOf } from "../../src/broker-clients/model";
import { answerTime } from "../../src/broker-compliance/data";
import { PURPOSES, type ConsentNote }
  from "../../src/broker-compliance/model";
import {
  BROKER_CONSENT_INITIAL, reduceBrokerConsent,
} from "../../src/broker-compliance/state";
import {
  consentSnapshot, snapshotOf, statusOf,
} from "../../src/broker-compliance/store";
import {
  channelBlock, recordingState, sendVerdict,
} from "../../src/broker-comms/rules";
import { recordingConsentOf } from "../../src/broker-comms/timeline";

/**
 * One consent store (W11): the consent page, Client 360 and the
 * messages page read the same answers, and a withdrawal has effect on
 * what the messages page lets through.
 */
const book = buildBrokerBook();
const ID = "cli-053";
const start: DemoState = { ...INITIAL, ...BROKER_CONSENT_INITIAL };

const record = (s: DemoState, purpose: ConsentNote["purpose"],
  granted: boolean): DemoState => reduceBrokerConsent(s, {
  type: "broker-consent-record", clientId: ID, purpose, granted,
  channel: "call", at: answerTime(BROKER_NOW, s.brokerConsentAdded.length),
  who: "gm" });

describe("the three readers agree", () => {
  it("before and after a change of mind", () => {
    const seed = recordingConsentOf(book.consents, ID);
    expect(seed).not.toBeNull();
    const s = record(start, "call_recording", seed!.granted === false);
    const added = s.brokerConsentAdded;
    const want = seed!.granted ? "withdrawn" : "given";

    // Page (consent grid), through the store.
    const page = snapshotOf(book, added, ID).call_recording;
    // Client 360.
    const c360 = consentsOf(book, ID, added)
      .find((x) => x.purpose === "call_recording")!.record;
    // Messages page.
    const msgs = recordingConsentOf(book.consents, ID, added);

    expect(page.status).toBe(want);
    expect(c360?.granted).toBe(want === "given");
    expect(msgs?.granted).toBe(want === "given");
    expect(c360?.at).toBe(page.at);
    expect(msgs?.at).toBe(page.at);
  });

  it("every purpose agrees, and unchanged ones keep the seed", () => {
    const s = record(start, "marketing", false);
    const snap = snapshotOf(book, s.brokerConsentAdded, ID);
    const c360 = consentsOf(book, ID, s.brokerConsentAdded);
    for (const p of PURPOSES) {
      const rec = c360.find((x) => x.purpose === p)!.record;
      const st = snap[p];
      expect(rec === null ? "none" : rec.granted ? "given" : "withdrawn")
        .toBe(st.status);
    }
    const seed = snapshotOf(book, [], ID);
    expect(snap.call_recording).toEqual(seed.call_recording);
    expect(statusOf(snap, "marketing")).toBe("withdrawn");
  });

  it("another client is not touched", () => {
    const s = record(start, "marketing", false);
    expect(snapshotOf(book, s.brokerConsentAdded, "cli-001"))
      .toEqual(snapshotOf(book, [], "cli-001"));
  });

  it("a later answer wins, the old line stays", () => {
    const a = record(start, "marketing", false);
    const b = record(a, "marketing", true);
    expect(b.brokerConsentAdded).toHaveLength(2);
    expect(snapshotOf(book, b.brokerConsentAdded, ID).marketing.status)
      .toBe("given");
  });
});

describe("the demo clock", () => {
  it("stamps an answer from the demo clock, one minute apart", () => {
    expect(answerTime(BROKER_NOW, 0)).toBe(BROKER_NOW);
    expect(answerTime(BROKER_NOW, 1)).toBe(
      `${BROKER_NOW.slice(0, 11)}10:01`);
    expect(answerTime("2026-10-27T23:59", 5)).toBe("2026-10-27T23:59");
    expect(answerTime("2026-10-27", 0)).toBe("2026-10-27T09:01");
  });
});

describe("what a withdrawal stops", () => {
  const snap = (...a: [ConsentNote["purpose"], boolean][]) => {
    let s = start;
    for (const [p, g] of a) s = record(s, p, g);
    return consentSnapshot([], s.brokerConsentAdded, ID);
  };

  it("marketing withdrawn: marketing is blocked on every channel", () => {
    const sn = snap(["marketing", false]);
    for (const ch of ["whatsapp", "sms", "email", "call"] as const) {
      const v = sendVerdict(sn, ch, "marketing");
      expect(v).toMatchObject({ ok: false, why: "marketing" });
    }
  });

  it("marketing withdrawn: service messages still go", () => {
    const sn = snap(["marketing", false]);
    for (const ch of ["whatsapp", "sms", "email", "call"] as const) {
      expect(sendVerdict(sn, ch, "service")).toEqual({ ok: true });
    }
  });

  it("marketing given or never asked: nothing is blocked", () => {
    expect(sendVerdict(snap(["marketing", true]), "email", "marketing"))
      .toEqual({ ok: true });
    expect(sendVerdict(snap(), "email", "marketing")).toEqual({ ok: true });
  });

  it("a withdrawn channel closes that channel only, for any kind", () => {
    const sn = snap(["channel_whatsapp", false]);
    expect(channelBlock(sn, "whatsapp")).toMatchObject({ ok: false,
      why: "channel" });
    expect(sendVerdict(sn, "whatsapp", "service")).toMatchObject({
      ok: false, why: "channel" });
    expect(sendVerdict(sn, "sms", "service")).toEqual({ ok: true });
    expect(sendVerdict(sn, "call", "service")).toEqual({ ok: true });
  });

  it("the channel can be opened again", () => {
    const sn = snap(["channel_sms", false], ["channel_sms", true]);
    expect(channelBlock(sn, "sms")).toEqual({ ok: true });
  });

  it("recording is on only while consent is given", () => {
    expect(recordingState(snap(["call_recording", true]))).toBe("on");
    expect(recordingState(snap(["call_recording", false])))
      .toBe("withdrawn");
    expect(recordingState(consentSnapshot([], [], ID))).toBe("none");
  });
});
