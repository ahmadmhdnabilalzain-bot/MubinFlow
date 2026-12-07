import { describe, expect, it } from "vitest";
import { checkCensus, checkFields, checkVehicleList, sameName }
  from "../../src/broker-docread/checks";
import { ageOn, daysBetween, plusDays, toIso, words }
  from "../../src/broker-docread/dates";
import { KINDS, fieldsOf, isSheetKind, KIND_TITLE }
  from "../../src/broker-docread/kinds";
import { chunk, sampleLines, withSampleLines }
  from "../../src/broker-docread/png-mark";
import { readBrokerDocument } from "../../src/broker-docread/read";
import {
  SAMPLE_PAPERS, SAMPLE_SHEETS, packZip, samplePdf, sampleCsv, sampleXlsx,
} from "../../src/broker-docread/samples";
import { zipFiles } from "../../src/broker-docread/zip-write";
import { readZip } from "../../src/docread/zip";

/** The demo's today: Tuesday 27 October 2026. */
const T = "2026-10-27";
const ctx = { today: T };
const paper = (id: string) => SAMPLE_PAPERS.find((p) => p.id === id)!;
const file = (name: string, bytes: Uint8Array, mime = "") =>
  ({ name, mime, bytes });
const readPaper = (id: string, c: Parameters<typeof readBrokerDocument>[2] =
  ctx) => readBrokerDocument(paper(id).kind, file("x.pdf",
  samplePdf(paper(id))), c);

describe("dates without the clock", () => {
  it("counts days and reads printed dates", () => {
    expect(daysBetween(T, "2026-11-16")).toBe(20);
    expect(daysBetween("2026-03-03", T)).toBe(238);
    expect(toIso("3 March 2026")).toBe("2026-03-03");
    expect(toIso("03/03/2026")).toBe("2026-03-03");
    expect(toIso("31 February 2026")).toBeNull();
    expect(toIso("soon")).toBeNull();
    expect(words("2026-03-03")).toBe("3 March 2026");
    expect(plusDays(T, 365)).toBe("2027-10-27");
    expect(plusDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(ageOn("2003-02-02", T)).toBe(23);
    expect(ageOn("2001-10-28", T)).toBe(24);
    expect(ageOn("2001-10-27", T)).toBe(25);
  });
});

describe("each kind is read from its SAMPLE", () => {
  const pdfKinds = SAMPLE_PAPERS.map((p) => p.id);
  it.each(pdfKinds)("%s: every required field is found", async (id) => {
    const r = await readPaper(id);
    expect(r.ok).toBe(true);
    expect(r.missing).toEqual([]);
    expect(r.confidence).toBe("sure");
    for (const d of fieldsOf(paper(id).kind)) {
      if (d.required) expect(r.fields[d.key], d.key).toBeTruthy();
    }
  });
  it("reads the values printed", async () => {
    const e = await readPaper("eid-ok");
    expect(e.fields).toMatchObject({ holder: "Layla Demo Rahman",
      idNumber: "784-1990-5550001-1", nationality: "Egyptian",
      dob: "12 May 1990", expires: "14 August 2028" });
    const reg = await readPaper("reg-ok");
    expect(reg.fields).toMatchObject({ plate: "48213", emirate: "Dubai",
      make: "Toyota", model: "Corolla", year: "2021", colour: "White",
      chassis: "MDEM4821900000417", expires: "30 June 2027",
      insurer: "Najma Demo Insurance" });
    expect((await readPaper("test-ok")).fields).toMatchObject({
      chassis: "MDEM4821900000417", testDate: "12 June 2026",
      result: "Pass" });
    expect((await readPaper("trade-ok")).fields).toMatchObject({
      company: "Najma Demo Trading LLC", expires: "14 September 2027" });
    expect((await readPaper("passport-ok")).fields).toMatchObject({
      number: "DEMO0123456", visaEmirate: "Dubai" });
    expect((await readPaper("salary-ok")).fields["salaryBand"])
      .toContain("Band B");
    expect((await readPaper("licence-ok")).fields).toMatchObject({
      licenceNumber: "DEMO-DL-100201", country: "United Arab Emirates" });
  });
  it("reads the same words from a SAMPLE picture", async () => {
    const png = withSampleLines(tinyPng(), paper("eid-expired").lines);
    const r = await readBrokerDocument("emirates_id", file("a.png", png,
      "image/png"), ctx);
    expect(r.fields["holder"]).toBe("Omar Demo Haddad");
    expect(r.basis).toContain("picture");
    expect(r.notes.map((n) => n.rule)).toContain("expired");
  });
  it("reads the census and the vehicle list, as CSV and as XLSX", async () => {
    for (const s of SAMPLE_SHEETS) {
      for (const f of [file(`${s.id}.csv`, sampleCsv(s), "text/csv"),
        file(`${s.id}.xlsx`, sampleXlsx(s))]) {
        const r = await readBrokerDocument(s.kind, f, ctx);
        expect(r.ok, f.name).toBe(true);
        expect(r.rows).toBe(s.rows.length);
      }
    }
    const c = await readBrokerDocument("census", file("c.csv",
      sampleCsv(SAMPLE_SHEETS[0]!)), ctx);
    expect(c.fields).toMatchObject({ members: "5", dependants: "2",
      withDob: "4" });
  });
  it("the pack opens as a zip with every file", async () => {
    const files = [{ name: "a.pdf", bytes: samplePdf(paper("eid-ok")) },
      { name: "b.csv", bytes: sampleCsv(SAMPLE_SHEETS[0]!) }];
    const z = await readZip(packZip(files));
    expect(z.ok && z.files.map((f) => f.name)).toEqual(["a.pdf", "b.csv"]);
    expect(packZip).toBeTypeOf("function");
    expect(zipFiles([]).length).toBe(22);
  });
});

describe("what it cannot read, it asks for", () => {
  it("a photo that is not a SAMPLE", async () => {
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
    const r = await readBrokerDocument("emirates_id", file("p.jpg", jpg,
      "image/jpeg"), ctx);
    expect(r.ok).toBe(false);
    expect(r.fields).toEqual({});
    expect(r.missing).toEqual(["holder", "idNumber", "nationality", "dob",
      "expires"]);
    expect(r.notes).toEqual([]);
    expect(r.basis).toMatch(/picture/);
  });
  it("an empty file, a wrong sheet, a HEIC", async () => {
    expect((await readBrokerDocument("licence", file("e.pdf",
      new Uint8Array(0)), ctx)).ok).toBe(false);
    expect((await readBrokerDocument("census", file("c.pdf",
      samplePdf(paper("eid-ok"))), ctx)).missing).toEqual(["members"]);
    expect((await readBrokerDocument("licence", file("a.heic",
      new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]), "image/heic"),
    ctx)).ok).toBe(false);
  });
  it("a text PDF with some labels gives some fields", async () => {
    const lines = ["Name: Test Demo Person", "Expiry date: 1 May 2030"];
    const { textPdf } = await import("../../src/broker-docread/source");
    const bytes = textPdf([lines.map((text, i) => ({ x: 50, y: 100 +
      i * 20, size: 11, text }))]);
    const r = await readBrokerDocument("emirates_id", file("t.pdf", bytes),
      ctx);
    expect(r.ok).toBe(true);
    expect(r.confidence).toBe("check");
    expect(r.missing).toEqual(["idNumber", "nationality", "dob"]);
  });
  it("a wrong paper is a note, not a refusal", async () => {
    const r = await readBrokerDocument("emirates_id", file("t.pdf",
      samplePdf(paper("test-ok"))), ctx);
    expect(r.notes.map((n) => n.rule)).toContain("wrong-paper");
  });
});

describe("checks, with dates around the demo clock", () => {
  const eid = (expires: string) => checkFields("emirates_id",
    { holder: "A B", expires }, ctx);
  it("expired, expiring, in date", () => {
    expect(eid("3 March 2026")[0]).toMatchObject({ rule: "expired",
      severity: "check", who: "client",
      text: "This Emirates ID expired on 3 March 2026. Ask for a " +
        "current one." });
    expect(eid("26 October 2026")[0]?.rule).toBe("expired");
    expect(eid("27 October 2026")[0]).toMatchObject({ rule: "expiring",
      severity: "note", text: "This Emirates ID expires today." });
    expect(eid("28 October 2026")[0]?.text)
      .toBe("This Emirates ID expires in 1 day.");
    expect(eid("16 November 2026")[0]?.text)
      .toBe("This Emirates ID expires in 20 days.");
    expect(eid("26 November 2026")[0]?.rule).toBe("expiring");
    expect(eid("27 November 2026")).toEqual([]);
  });
  it("a licence and a passport say which part ended", () => {
    expect(checkFields("licence", { expires: "1 January 2026" }, ctx)[0]
      ?.text).toMatch(/^This driving licence expired/);
    const p = checkFields("passport_visa", { expires: "1 January 2031",
      visaExpires: "30 October 2026" }, ctx);
    expect(p[0]?.text).toBe("The visa on this passport and visa expires " +
      "in 3 days.");
  });
  it("names that differ, on the form and across papers", () => {
    const f = { holder: "Layla Demo Rahman" };
    expect(checkFields("emirates_id", f, { ...ctx, formName:
      "Layla Rahman" })).toEqual([]);
    expect(checkFields("emirates_id", f, { ...ctx, formName:
      "Omar Haddad" })[0]).toMatchObject({ rule: "name",
      severity: "check", who: "handler" });
    const o = checkFields("licence", { holder: "Omar Demo Haddad" },
      { ...ctx, others: { emirates_id: f } });
    expect(o[0]?.text).toContain("differs from the name on the " +
      "Emirates ID (Layla Demo Rahman)");
    expect(sameName("Rahman Layla Demo", "Layla Demo Rahman")).toBe(true);
    expect(sameName("Layla", "Omar")).toBe(false);
  });
  it("chassis against the other paper and the form", () => {
    const reg = { chassis: "MDEM1" };
    expect(checkFields("registration_card", reg, { ...ctx, others: {
      test_certificate: { chassis: "MDEM 1" } } })).toEqual([]);
    const n = checkFields("registration_card", reg, { ...ctx, others: {
      test_certificate: { chassis: "MDEM2" } }, formChassis: "MDEM3" });
    expect(n.map((x) => x.rule)).toEqual(["chassis", "chassis"]);
    expect(n[0]?.text).toBe("The chassis number on this vehicle " +
      "registration card (MDEM1) differs from the form (MDEM3).");
    expect(checkFields("test_certificate", { chassis: "MDEM2" }, { ...ctx,
      others: { registration_card: reg } })[0]?.text).toContain(
      "differs from the vehicle registration card (MDEM1)");
  });
  it("a registration that ends before the policy starts", () => {
    const f = { expires: "30 November 2026" };
    expect(checkFields("registration_card", f, { ...ctx, policyStart:
      "2026-12-01" })[0]).toMatchObject({ rule: "reg-before-start",
      severity: "check" });
    expect(checkFields("registration_card", f, { ...ctx, policyStart:
      "2026-11-30" }).map((n) => n.rule)).not.toContain(
      "reg-before-start");
  });
  it("a licence held under a year, a driver under 25", () => {
    const f = { issued: "27 April 2026", dob: "2 February 2003" };
    const n = checkFields("licence", f, ctx);
    expect(n.map((x) => x.rule)).toEqual(["new-driver", "under-25"]);
    expect(n[0]?.text).toBe("This licence was issued 6 months ago (new " +
      "driver): insurers may add a loading.");
    expect(n[0]?.severity).toBe("note");
    expect(checkFields("licence", { issued: "28 October 2025" }, ctx))
      .toHaveLength(1);
    expect(checkFields("licence", { issued: "27 October 2025" }, ctx))
      .toEqual([]);
    expect(checkFields("licence", { issued: "20 October 2026" }, ctx)[0]
      ?.text).toContain("less than a month");
    expect(checkFields("emirates_id", { dob: "2 February 2003" }, ctx))
      .toEqual([]);
    expect(checkFields("emirates_id", { dob: "2 February 2003" },
      { ...ctx, purpose: "motor" })[0]?.rule).toBe("under-25");
    expect(checkFields("emirates_id", {}, { ...ctx, purpose: "motor",
      formDob: "28 October 2001" })[0]?.text).toContain("is 24");
    expect(checkFields("emirates_id", { dob: "27 October 2001" },
      { ...ctx, purpose: "motor" })).toEqual([]);
  });
  it("a trade licence ending in the policy year", () => {
    const f = { expires: "14 September 2027" };
    expect(checkFields("trade_licence", f, ctx)[0]).toMatchObject({
      rule: "trade-in-year", severity: "note" });
    expect(checkFields("trade_licence", { expires: "28 October 2027" },
      ctx)).toEqual([]);
    expect(checkFields("trade_licence", f, { ...ctx, policyEnd:
      "2027-06-30" })).toEqual([]);
    expect(checkFields("trade_licence", { expires: "10 November 2026" },
      ctx)[0]?.rule).toBe("expiring");
  });
  it("census rows: missing dates of birth and duplicates", () => {
    expect(checkCensus([{ name: "A B", dob: "1 May 1990" }])).toEqual([]);
    expect(checkCensus([{ name: "A B", dob: "" }])[0]?.text).toBe(
      "A B has no date of birth. The insurer needs one for every member.");
    // Each problem is named: one note per member, never a merged count.
    const two = checkCensus([{ name: "A", dob: "" }, { name: "B", dob: "x" }]);
    expect(two.map((n) => n.text)).toEqual([
      "A has no date of birth. The insurer needs one for every member.",
      "B has a date of birth that is not a real date (x). Please " +
        "correct it."]);
    const dup = checkCensus([{ name: "Ali Demo", dob: "1 May 1990" },
      { name: "Demo Ali", dob: "1 May 1990" }]);
    expect(dup).toHaveLength(1);
    expect(dup[0]?.rule).toBe("census-duplicate");
  });
  it("vehicle list: a plate twice, a chassis missing", () => {
    expect(checkVehicleList([{ plate: "1", chassis: "x" }])).toEqual([]);
    const n = checkVehicleList([{ plate: "D 1", chassis: "" },
      { plate: "d1", chassis: "" }]);
    expect(n.map((x) => x.rule)).toEqual(["list-duplicate",
      "list-chassis"]);
  });
});

describe("the SAMPLE pack brings out its notes", () => {
  const rules = async (id: string, c = ctx) =>
    (await readPaper(id, c)).notes.map((n) => n.rule);
  it("the expired Emirates ID", async () => {
    const n = (await readPaper("eid-expired")).notes;
    expect(n).toHaveLength(1);
    expect(n[0]?.text).toContain("expired on 3 March 2026");
  });
  it("20 days left, a clean one, a new young driver, a trade licence",
    async () => {
      expect(await rules("eid-soon")).toEqual(["expiring"]);
      expect(await rules("eid-ok")).toEqual([]);
      expect(await rules("licence-ok")).toEqual([]);
      expect(await rules("licence-new")).toEqual(["new-driver",
        "under-25"]);
      expect(await rules("trade-ok")).toEqual(["trade-in-year"]);
    });
  it("the two papers whose chassis differ", async () => {
    const reg = await readPaper("reg-mismatch");
    const test = await readPaper("test-mismatch", { ...ctx, others: {
      registration_card: reg.fields } });
    expect(test.notes.map((n) => n.rule)).toEqual(["chassis"]);
    const ok = await readPaper("test-ok", { ...ctx, others: {
      registration_card: (await readPaper("reg-ok")).fields } });
    expect(ok.notes).toEqual([]);
  });
  it("the census and the list", async () => {
    const c = await readBrokerDocument("census", file("c.csv",
      sampleCsv(SAMPLE_SHEETS[0]!)), ctx);
    expect(c.notes.map((n) => n.rule)).toEqual(["census-dob"]);
    const v = await readBrokerDocument("vehicle_list", file("v.csv",
      sampleCsv(SAMPLE_SHEETS[1]!)), ctx);
    expect(v.notes.map((n) => n.rule)).toEqual(["list-chassis"]);
  });
});

describe("never blocks", () => {
  it("every note is a note or worth checking, with who and a sentence",
    async () => {
      for (const p of SAMPLE_PAPERS) {
        for (const n of (await readPaper(p.id)).notes) {
          expect(["note", "check"]).toContain(n.severity);
          expect(["client", "handler"]).toContain(n.who);
          expect(n.text.length).toBeGreaterThan(10);
          expect(n.text).not.toMatch(/approv/i);
        }
      }
    });
  it("no result carries a flag that stops the person", async () => {
    const r = await readPaper("eid-expired");
    expect(Object.keys(r).sort()).toEqual(["basis", "confidence",
      "fields", "fileName", "kind", "missing", "notes", "ok", "rows"]);
  });
  it("covers every kind with a title and a way to read it", () => {
    for (const k of KINDS) {
      expect(KIND_TITLE[k]).toBeTruthy();
      expect(isSheetKind(k) || fieldsOf(k).length > 0).toBe(true);
    }
  });
  it("a picture carries its words and nothing else is read", () => {
    const png = withSampleLines(tinyPng(), ["a", "b"]);
    expect(sampleLines(png)).toEqual(["a", "b"]);
    expect(sampleLines(tinyPng())).toBeNull();
    expect(sampleLines(new Uint8Array([1, 2, 3]))).toBeNull();
    expect(chunk("mfSm", new Uint8Array(0)).length).toBe(12);
  });
});

/** The smallest PNG the chunk walker accepts: signature, IHDR, IEND. */
function tinyPng(): Uint8Array {
  const ihdr = new Uint8Array(13);
  ihdr[3] = 1; ihdr[7] = 1; ihdr[8] = 8;
  const parts = [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a,
    0x0a]), chunk("IHDR", ihdr), chunk("IEND", new Uint8Array(0))];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
