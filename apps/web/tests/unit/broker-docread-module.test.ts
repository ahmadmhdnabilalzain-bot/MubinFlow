import { describe, expect, it } from "vitest";
import type { AuditAddition } from "../../src/demo/audit-state";
import type { AuditCtx } from "../../src/kernel/define";
import { AREAS } from "../../src/broker-docread/areas";
import { docReadAudit } from "../../src/broker-docread/audit";
import { intake } from "../../src/broker-docread/intake";
import expectation from "../../src/broker-docread/kernel.expect";
import mod from "../../src/broker-docread/module";
import {
  SAMPLE_PAPERS, packZip, sampleCsv, samplePdf, SAMPLE_SHEETS,
} from "../../src/broker-docread/samples";
import {
  DOCREAD_INITIAL, openChecks, readingsOf, reduceDocRead,
  type SavedReading,
} from "../../src/broker-docread/state";

const T = "2026-10-27";
const paper = (id: string) => SAMPLE_PAPERS.find((p) => p.id === id)!;
const pdf = (id: string) => ({ name: `${id}.pdf`, mime: "",
  bytes: samplePdf(paper(id)) });

const saved = (over: Partial<SavedReading> = {}):
  Omit<SavedReading, "id"> => ({ kind: "emirates_id", subject: "cli-1",
  fileName: "a.pdf", fields: { holder: "A B" }, notes: [{ rule: "expired",
    severity: "check", who: "client", text: "x" }], confidence: "sure",
  role: "employee", on: T, ...over });

describe("intake: files, bundles and the papers beside each other", () => {
  it("reads several files, each as its own paper", async () => {
    const r = await intake("emirates_id", [pdf("eid-ok"),
      pdf("licence-ok")], { today: T });
    expect(r.readings.map((x) => x.kind)).toEqual(["emirates_id",
      "emirates_id"]);
    // Not a zip: the chosen kind is kept, and a wrong paper is a note.
    expect(r.readings[1]!.notes.map((n) => n.rule)).toContain(
      "wrong-paper");
  });
  it("opens a zip and reads each paper as the paper it says it is",
    async () => {
      const zip = packZip([
        { name: "reg.pdf", bytes: samplePdf(paper("reg-mismatch")) },
        { name: "test.pdf", bytes: samplePdf(paper("test-mismatch")) },
        { name: "census.csv", bytes: sampleCsv(SAMPLE_SHEETS[0]!) }]);
      const r = await intake("emirates_id", [{ name: "bundle.zip",
        mime: "application/zip", bytes: zip }], { today: T });
      expect(r.readings.map((x) => x.kind)).toEqual(["registration_card",
        "test_certificate", "census"]);
      // The card and its certificate, read in one bundle, are compared.
      expect(r.readings[1]!.notes.map((n) => n.rule)).toEqual(["chassis"]);
      expect(r.readings[2]!.notes.map((n) => n.rule)).toEqual(["census-dob"]);
      expect(r.skipped).toEqual([]);
    });
  it("lists a damaged zip instead of dropping it", async () => {
    const r = await intake("licence", [{ name: "bad.zip", mime: "",
      bytes: new Uint8Array([0x50, 0x4b, 3, 4, 1, 2, 3]) }], { today: T });
    expect(r.readings).toEqual([]);
    expect(r.skipped[0]).toMatch(/^bad\.zip:/);
  });
  it("compares with papers the page already holds", async () => {
    const r = await intake("test_certificate", [pdf("test-mismatch")],
      { today: T, others: { registration_card: { chassis: "MDEM1" } } });
    expect(r.readings[0]!.notes.map((n) => n.rule)).toEqual(["chassis"]);
  });
});

describe("the saved readings slice", () => {
  it("adds newest first, with ids, and reads back by client", () => {
    let s = reduceDocRead(DOCREAD_INITIAL, { type: "broker-docread-save",
      reading: saved() });
    s = reduceDocRead(s, { type: "broker-docread-save",
      reading: saved({ subject: "cli-2", kind: "licence", notes: [] }) });
    s = reduceDocRead(s, { type: "broker-docread-save",
      reading: saved({ fileName: "b.pdf" }) });
    expect(s.brokerDocReads.map((r) => r.id)).toEqual([3, 2, 1]);
    expect(s.brokerNextDocRead).toBe(4);
    expect(readingsOf(s, "cli-1").map((r) => r.fileName)).toEqual(["b.pdf",
      "a.pdf"]);
    expect(readingsOf(s, null)).toEqual([]);
    expect(openChecks(s, "cli-1")).toHaveLength(2);
    expect(openChecks(s, "cli-2")).toEqual([]);
    expect(DOCREAD_INITIAL.brokerDocReads).toEqual([]);
  });
  it("saves a reading with missing fields and notes: nothing blocks", () => {
    const s = reduceDocRead(DOCREAD_INITIAL, { type: "broker-docread-save",
      reading: saved({ fields: {}, confidence: "unsure" }) });
    expect(s.brokerDocReads).toHaveLength(1);
  });
});

describe("audit, areas and the module", () => {
  it("the audit line carries no name, number or date of birth", () => {
    const make = (action: string, area: AuditAddition["area"],
      subject: AuditAddition["subject"], summary: string): AuditAddition =>
      ({ action, area, actorId: "x", on: "d", subject, summary });
    const ctx = { who: "Ali", make } as unknown as AuditCtx;
    const line = docReadAudit({ type: "broker-docread-save", reading:
      saved({ fields: { holder: "Layla Demo Rahman", idNumber: "784" } }) },
    ctx)!;
    expect(line.summary).toBe("Ali saved the Emirates ID read by the " +
      "demo reader (1 notes, 1 worth checking).");
    expect(line.summary).not.toContain("Layla");
    expect(line.summary).not.toContain("784");
  });
  it("is the broker sector only, for the quoting seats", () => {
    expect(mod.sectors).toEqual(["broker"]);
    for (const a of AREAS) {
      expect(a.roles).toEqual(["gm", "manager", "employee"]);
    }
  });
  it("states what it adds", () => {
    expect(expectation.areas).toEqual(AREAS.map((a) => a.id));
    expect(expectation.sections).toEqual(["broker-docread"]);
    expect(expectation.stateKeys).toEqual(["brokerDocReads",
      "brokerNextDocRead"]);
    expect(expectation.reducers).toEqual(["broker-docread-save"]);
  });
});
