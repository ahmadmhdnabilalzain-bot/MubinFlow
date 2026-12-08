import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkCensus, checkVehicleList } from "../../src/broker-docread/checks";
import { dayText } from "../../src/broker-docread/DayInput";
import { toIso } from "../../src/broker-docread/dates";
import { readBrokerDocument } from "../../src/broker-docread/read";
import {
  sampleCsv, samplePdf, SAMPLE_PAPERS, SAMPLE_SHEETS,
} from "../../src/broker-docread/samples";
import { SAMPLE_LABEL } from "../../src/broker-docread/words";
import { samplesOf } from "../../src/broker-docread/SamplePanel";
import { invoiceNoOf, paid, policyNoOf }
  from "../../src/broker-funnel/complete";
import { readCensus, readVehicles }
  from "../../src/broker-funnel/corporate/parse";
import { certificateDoc, receiptDoc } from "../../src/broker-funnel/docs";
import { cards } from "../../src/broker-funnel/price";
import { BLANK_CAR } from "../../src/broker-funnel/samples";
import { FUNNEL_INITIAL } from "../../src/broker-funnel/state";
import type { Journey } from "../../src/broker-funnel/types";
import { newJourney } from "../../src/broker-funnel/useJourney";

/** FX2: the public quote journeys, walk findings AW11 and AW12. */
const T = "2026-10-27";
const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);
const sheet = (name: string, text: string, kind: "census" | "vehicle_list") =>
  readBrokerDocument(kind, { name, mime: "text/csv", bytes: bytes(text) });

describe("AW12 #16: the census names each problem and counts rightly", () => {
  const text = [
    "name,relation,gender,date_of_birth,category,employee_name",
    "Sana Demo,employee,female,1992-09-09,A,",
    "Nadim Demo,employee,male,,B,",
    "Rania Demo,employee,female,1990-02-30,B,",
    "Omar Demo,employee,male,1985-03-14,A,"].join("\n");

  it("the reader's notes: one per member, by name, never a merged count",
    async () => {
      const r = await sheet("c.csv", text, "census");
      const dob = r.notes.filter((n) => n.rule === "census-dob")
        .map((n) => n.text);
      expect(dob).toEqual([
        "Nadim Demo has no date of birth. The insurer needs one for " +
          "every member.",
        "Rania Demo has a date of birth that is not a real date " +
          "(1990-02-30). Please correct it."]);
      expect(r.notes.join()).not.toMatch(/members have no/);
    });

  it("the request form: 30 February is rejected, never a member", () => {
    const r = readCensus(text, T);
    expect(r.rows.map((m) => m.name)).toEqual(["Sana Demo", "Omar Demo"]);
    expect(r.problems).toEqual([
      "Row 3 (Nadim Demo): the date of birth is missing.",
      "Row 4 (Rania Demo): 1990-02-30 is not a real date. Write the " +
        "date of birth as day/month/year."]);
  });

  it("a day-first date of birth is read and stored as an ISO day", () => {
    const r = readCensus([
      "name,relation,gender,date_of_birth,category,employee_name",
      "Sana Demo,employee,female,09/09/1992,A,"].join("\n"), T);
    expect(r.problems).toEqual([]);
    expect(r.rows[0]?.dob).toBe("1992-09-09");
  });

  it("a date of birth in the future is named too", () => {
    const r = readCensus([
      "name,relation,gender,date_of_birth,category,employee_name",
      "Sana Demo,employee,female,2030-01-01,A,"].join("\n"), T);
    expect(r.problems).toEqual(["Row 2 (Sana Demo): the date of birth " +
      "must be in the past."]);
  });

  it("checkCensus counts every empty date, each by name", () => {
    const notes = checkCensus([{ name: "A", dob: "" }, { name: "B", dob: "" },
      { name: "C", dob: "1 May 1990" }]);
    expect(notes).toHaveLength(2);
    expect(notes.map((n) => n.text.split(" ")[0])).toEqual(["A", "B"]);
  });
});

describe("AW12 #19: no chassis note without a chassis column", () => {
  const noColumn = "make,model,year,value_aed,plate\n" +
    "Toyota,Hiace,2022,84500,DX A 4821\n" +
    "Nissan,Urvan,2020,72000,DX B 5100\n" +
    "Ford,Transit,2023,79000,DX A 1202";
  it("the reader gives no chassis note for a list without the column",
    async () => {
      const r = await sheet("v.csv", noColumn, "vehicle_list");
      expect(r.rows).toBe(3);
      expect(r.notes.some((n) => n.rule === "list-chassis")).toBe(false);
    });
  it("a list with the column still names the empty one", async () => {
    const r = await sheet("v.csv", sampleText("vehicles"), "vehicle_list");
    expect(r.notes.map((n) => n.rule)).toContain("list-chassis");
    expect(checkVehicleList([{ plate: "A 1", chassis: "" }], true))
      .toHaveLength(1);
    expect(checkVehicleList([{ plate: "A 1", chassis: "" }], false))
      .toHaveLength(0);
  });
  it("the form's own reader agrees on the rows it takes", () => {
    expect(readVehicles(noColumn, T).rows).toHaveLength(3);
  });
});

const sampleText = (id: string): string => new TextDecoder().decode(
  sampleCsv(SAMPLE_SHEETS.find((s) => s.id === id)!));

describe("AW11 #1, #23: the samples are offered in the journey", () => {
  it("each paper kind a visitor uploads has samples, with a label", () => {
    for (const kind of ["registration_card", "test_certificate",
      "emirates_id", "trade_licence", "census", "vehicle_list"] as const) {
      expect(samplesOf(kind).length, kind).toBeGreaterThan(0);
    }
  });
  it("the notes' samples are there by name", () => {
    expect(samplesOf("emirates_id").map((x) => x.label))
      .toContain("Sample: expired Emirates ID");
    expect(samplesOf("registration_card").map((x) => x.label))
      .toContain("Sample: registration card with a different chassis");
    expect(samplesOf("test_certificate").map((x) => x.label))
      .toContain("Sample: test certificate with a different chassis");
  });
  it("every sample paper and sheet has a visitor label", () => {
    for (const d of [...SAMPLE_PAPERS, ...SAMPLE_SHEETS]) {
      expect(SAMPLE_LABEL[d.id], d.id).toMatch(/^Sample: /);
    }
  });
  it("the expired ID sample shows its note and the reading never blocks",
    async () => {
      const d = SAMPLE_PAPERS.find((x) => x.id === "eid-expired")!;
      const r = await readBrokerDocument("emirates_id",
        { name: "eid-expired.pdf", mime: "application/pdf",
          bytes: samplePdf(d) }, { today: T, purpose: "motor" });
      expect(r.ok).toBe(true);
      expect(r.notes.map((n) => n.text).join(" ")).toContain(
        "expired on 3 March 2026");
    });
  it("the other chassis shows its note beside the form's chassis",
    async () => {
      const d = SAMPLE_PAPERS.find((x) => x.id === "reg-mismatch")!;
      const r = await readBrokerDocument("registration_card",
        { name: "reg-mismatch.pdf", mime: "application/pdf",
          bytes: samplePdf(d) },
        { today: T, formChassis: "SMP9C2L3R4N5T6V70" });
      expect(r.ok).toBe(true);
      expect(r.notes.some((n) => n.rule === "chassis")).toBe(true);
    });
  it("a trade licence reading carries the company, to fill the form",
    async () => {
      const d = SAMPLE_PAPERS.find((x) => x.id === "trade-ok")!;
      const r = await readBrokerDocument("trade_licence",
        { name: "trade-ok.pdf", mime: "application/pdf",
          bytes: samplePdf(d) }, { today: T });
      expect(r.fields["company"]).toBe("Najma Demo Trading LLC");
      expect(r.fields["licenceNumber"]).toBe("DEMO-TL-204815");
    });
});

describe("no link on a public journey leads to the sign-in or staff", () => {
  const root = join(__dirname, "../../src");
  /** Source of every public journey screen and its sample panel. */
  const files = (): string[] => {
    const out: string[] = [];
    const walk = (dir: string): void => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name)) out.push(p);
      }
    };
    walk(join(root, "broker-funnel"));
    for (const f of ["DocumentUpload.tsx", "SamplePanel.tsx",
      "ReadingCard.tsx", "Notes.tsx", "DayInput.tsx"]) {
      out.push(join(root, "broker-docread", f));
    }
    // Unfinished.tsx is the staff page of online quotes, not a visitor's.
    return out.filter((p) => !p.endsWith("Unfinished.tsx"));
  };
  it("no href or address points at the staff sample page or any staff " +
    "route", () => {
    for (const f of files()) {
      const text = readFileSync(f, "utf8");
      expect(text, f).not.toMatch(/broker-docread\/samples/);
      for (const m of text.matchAll(/href=["{`]+([^"}`]*)/g)) {
        const to = m[1]!;
        // A written address: the start screen, a quote link, or (FX11,
        // a signed-in client's way back) the customer app's own Home.
        // A name in braces is the sample CSV's data link (Parts.tsx).
        const ok = /^#\/(get-quote\/.*|client)?$/.test(to) ||
          to === "href" ||
          to.startsWith("quoteHref(");
        expect(ok, `${f}: ${to}`).toBe(true);
      }
      expect(text, f).not.toMatch(
        /location\.hash\s*=\s*["`]#\/(crm|broker|bkprem|people|sign)/);
    }
  });
});

describe("AW11 #26: one numbering style, plain labels and dates", () => {
  const about = { name: "Mariam Al Demo", mobile: "050 123 4567",
    email: "mariam@demo.example", emirate: "dubai" as const };
  const car = { ...BLANK_CAR, make: "Toyota", model: "Corolla",
    year: "2021", dob: "1990-05-14", licenceIssue: "2010-06-01",
    yearsNoClaim: "3", value: "55000", cylinders: "4", plate: "DX A 7012",
    chassis: "SMP9C2L3R4N5T6V70" };
  const j0 = { ...newJourney(FUNNEL_INITIAL.brokerFunnel, "motor", null),
    about, car };
  const card = cards(car, about, T, "comprehensive", {})[0]!;
  const j: Journey = paid({ ...j0, choice: { insurerId: card.insurerId,
    cover: "comprehensive" } }, [], card, "card", T, "fnc-0001");

  it("policy, invoice, receipt and certificate read like the book's", () => {
    expect(j.policyNo).toMatch(/^[A-Z]{3}-2026-90001M$/);
    expect(j.invoiceNo).toBe(`INV-2026-90001M`);
    expect(j.receiptNo).toBe("RCT-2026-90001");
    expect(j.certificateNo).toBe("CERT-2026-90001");
    expect(invoiceNoOf("PN-MOT-2026-0001")).toBe("INV-MOT-2026-0001");
    expect(policyNoOf(3, "2026", "ins-sadaf")).toBe("SDF-2026-90003M");
  });
  it("the certificate and the receipt are labelled by what they are", () => {
    expect(certificateDoc(j).label).toBe("Certificate");
    expect(receiptDoc(j).label).toBe("Receipt");
  });
  it("dates are written out in the two papers", () => {
    const meta = (d: ReturnType<typeof certificateDoc>) =>
      JSON.stringify(d.meta);
    expect(meta(certificateDoc(j))).toContain("27 October 2026");
    expect(meta(certificateDoc(j))).toContain("26 October 2027");
    expect(meta(certificateDoc(j))).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(meta(receiptDoc(j))).toContain("27 October 2026");
    expect(meta(receiptDoc(j))).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });
});

describe("AW12 #21: dates are written day first", () => {
  it("shows an ISO day as day/month/year", () => {
    expect(dayText("2026-10-27")).toBe("27/10/2026");
    expect(dayText("")).toBe("");
  });
  it("reads day-first and ISO, and refuses 30 February", () => {
    expect(toIso("27/10/2026")).toBe("2026-10-27");
    expect(toIso("2026-10-27")).toBe("2026-10-27");
    expect(toIso("30/02/2026")).toBeNull();
  });
});

describe("AW13 #14: every sample passes the journey's own checks", () => {
  it("each simulated car has a valid 17-character chassis and fills a " +
    "form that passes the car checks", async () => {
    const { SAMPLE_CARS, fromCard, fromTest } = await import(
      "../../src/broker-funnel/samples");
    const { chassisOk, carProblems } = await import(
      "../../src/broker-funnel/validate");
    const { valueRange } = await import("../../src/broker-funnel/value");
    for (const c of SAMPLE_CARS) {
      expect(chassisOk(c.chassis), c.id).toBe(true);
      const car = { ...BLANK_CAR, ...fromCard(c), ...fromTest(c),
        dob: "1990-05-14", licenceIssue: "2010-06-01", yearsNoClaim: "3",
        value: String(valueRange(c.body, c.year, T).suggested) };
      expect(carProblems(car, { today: T, range: valueRange(c.body, c.year,
        T) }), c.id).toEqual({});
    }
  });
  it("every sample paper's chassis is valid too", async () => {
    const { chassisOk } = await import("../../src/broker-funnel/validate");
    const { labelled } = await import("../../src/broker-docread/read");
    for (const d of SAMPLE_PAPERS) {
      const c = labelled(d.kind, d.lines)["chassis"];
      if (c !== undefined) expect(chassisOk(c), d.id).toBe(true);
    }
    for (const s of SAMPLE_SHEETS) {
      const at = s.header.indexOf("chassis");
      if (at >= 0) for (const r of s.rows) {
        if (r[at] !== "") expect(chassisOk(r[at]!), s.id).toBe(true);
      }
    }
  });
});
