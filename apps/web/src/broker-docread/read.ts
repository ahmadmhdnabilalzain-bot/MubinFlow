import type { Mark } from "../docread/types";
import { readPdf } from "../docread/pdf-read";
import type { Inflate } from "../docread/inflate";
import {
  checkAssetSchedule, checkCensus, checkFields, checkVehicleList,
} from "./checks";
import {
  fieldsOf, HEADINGS, isSheetKind, KIND_TITLE, type DocKind,
} from "./kinds";
import { isPng, sampleLines } from "./png-mark";
import { columns, headerRow, readRows, type Rows } from "./sheet";
import { BROKER_TODAY } from "./source";
import type { BrokerReading, CheckCtx, FileIn, Fields, Note } from "./types";

/**
 * THE READER. `readBrokerDocument(kind, file, ctx?)` takes the bytes
 * of one file and answers `{ fields, notes, confidence }`. The demo
 * reader reads the SAMPLE papers exactly (a PDF by its text, a picture
 * by the words the sample carries) and any other text PDF as well as
 * its labels allow. Anything it cannot read comes back as "missing",
 * for the person to type. It never looks at the file name, and it
 * never refuses to go on: a note is a note.
 */
export const DEMO_LINE = "Demo reader: the live product uses a " +
  "document-AI service.";
export const TYPE_IT = "I could not read this part: please type it.";

const empty = (kind: DocKind, name: string, basis: string,
  missing: string[]): BrokerReading => ({ kind, fileName: name, ok: false,
  fields: {}, missing, notes: [], confidence: "unsure", basis, rows: 0 });

/** The text lines of a PDF, runs on one baseline joined left to right. */
export async function pdfLines(bytes: Uint8Array, inflate?: Inflate)
  : Promise<string[] | null> {
  const pdf = await readPdf(bytes, inflate);
  if (!pdf.ok) return null;
  const out: string[] = [];
  for (const p of pdf.pages) {
    const byY = new Map<number, { x: number; text: string }[]>();
    for (const r of p.runs) {
      const y = Math.round(r.y / 3);
      byY.set(y, [...(byY.get(y) ?? []), { x: r.x, text: r.text }]);
    }
    for (const y of [...byY.keys()].sort((a, b) => a - b)) {
      out.push(byY.get(y)!.sort((a, b) => a.x - b.x)
        .map((r) => r.text.trim()).join(" ").trim());
    }
  }
  return out.filter((l) => l !== "");
}

const LABELLED = /^\s*([A-Za-z][A-Za-z ./]*?)\s*:\s*(\S.*)$/;

/** "Label: value" lines to fields, by the printed labels of the kind. */
export function labelled(kind: DocKind, lines: readonly string[]): Fields {
  const out: Fields = {};
  for (const line of lines) {
    const m = LABELLED.exec(line);
    if (m === null) continue;
    const label = m[1]!.trim().toLowerCase();
    for (const d of fieldsOf(kind)) {
      if (out[d.key] === undefined && d.labels.includes(label)) {
        out[d.key] = m[2]!.trim();
      }
    }
  }
  return out;
}

const headingOf = (lines: readonly string[]): DocKind | null => {
  for (const l of lines.slice(0, 4)) {
    const hit = HEADINGS.find(([, re]) => re.test(l));
    if (hit !== undefined) return hit[0];
  }
  return null;
};

/** Everything after the text is in hand: fields, notes, confidence. */
export function readFromLines(kind: DocKind, name: string,
  lines: readonly string[], ctx: CheckCtx, basis: string): BrokerReading {
  const fields = labelled(kind, lines);
  const defs = fieldsOf(kind);
  const missing = defs.filter((d) => d.required && fields[d.key] ===
    undefined).map((d) => d.key);
  const found = Object.keys(fields).length;
  const notes: Note[] = [];
  const seen = headingOf(lines);
  if (seen !== null && seen !== kind) notes.push({ rule: "wrong-paper",
    severity: "note", who: "handler", text: `This looks like a ` +
    `${KIND_TITLE[seen].toLowerCase()}, not a ` +
    `${KIND_TITLE[kind].toLowerCase()}. Check you chose the right paper.` });
  notes.push(...checkFields(kind, fields, ctx));
  const confidence: Mark = found === 0 ? "unsure"
    : missing.length === 0 ? "sure" : "check";
  return { kind, fileName: name, ok: found > 0, fields, missing, notes,
    confidence, basis, rows: 0 };
}

const CENSUS = { name: ["name", "member", "member name", "full name"],
  dob: ["date of birth", "date_of_birth", "dob", "birth date"],
  gender: ["gender", "sex"],
  category: ["category", "relationship", "relation", "member type"] };
const LIST = { plate: ["plate", "plate number", "plate no"],
  make: ["make"], model: ["model"], year: ["year", "model year"],
  chassis: ["chassis", "chassis number", "chassis no", "vin"] };
const ASSETS = { location: ["location", "site", "premises", "address"],
  emirate: ["emirate"], building: ["building_aed", "building sum",
    "building"],
  contents: ["contents_aed", "contents sum", "contents"],
  stock: ["stock_aed", "stock sum", "stock"],
  machinery: ["machinery_aed", "machinery sum", "machinery"] };
const KNOWN = (m: Record<string, readonly string[]>): string[] =>
  Object.values(m).flat();

const DEPENDANT = /spouse|wife|husband|child|son|daughter|dependant|dependent/i;

function readSheet(kind: DocKind, name: string, rows: Rows): BrokerReading {
  const sheet: Record<string, readonly string[]> = kind === "census"
    ? CENSUS : kind === "asset_schedule" ? ASSETS : LIST;
  const at = headerRow(rows, KNOWN(sheet));
  const col = columns(rows[at] ?? [], sheet);
  const need = kind === "census" ? "name"
    : kind === "asset_schedule" ? "location" : "plate";
  const body = rows.slice(at + 1).filter((r) => r.some((c) => c.trim()));
  if ((col[need] ?? -1) < 0 || body.length === 0) return empty(kind, name,
    `I could not find the ${(col[need] ?? -1) < 0 ? need : "rows"} in ` +
    "this sheet.", kind === "census" ? ["members"]
    : kind === "asset_schedule" ? ["locations"] : ["vehicles"]);
  const cell = (r: string[], k: string): string =>
    (col[k] ?? -1) < 0 ? "" : (r[col[k]!] ?? "").trim();
  if (kind === "census") {
    const members = body.map((r) => ({ name: cell(r, "name"),
      dob: cell(r, "dob"), category: cell(r, "category") }));
    const fields: Fields = { members: String(members.length),
      dependants: String(members.filter((m) => DEPENDANT.test(m.category))
        .length), withDob: String(members.filter((m) => m.dob !== "")
        .length) };
    return { kind, fileName: name, ok: true, fields, missing: [],
      notes: checkCensus(members), confidence: "sure",
      basis: "Read from the rows of the sheet", rows: members.length };
  }
  if (kind === "asset_schedule") {
    const locs = body.map((r) => ({ location: cell(r, "location"),
      sums: ["building", "contents", "stock", "machinery"].map((k) =>
        cell(r, k)) }));
    const total = body.reduce((t, r) => t + ["building", "contents",
      "stock", "machinery"].reduce((n, k) => n + (Number(cell(r, k)
      .replace(/[^0-9.]/g, "")) || 0), 0), 0);
    return { kind, fileName: name, ok: true, fields: {
      locations: String(locs.length), totalAed: String(Math.round(total)),
    }, missing: [], notes: checkAssetSchedule(locs), confidence: "sure",
    basis: "Read from the rows of the sheet", rows: locs.length,
    table: { header: rows[at] ?? [], rows: body } };
  }
  const cars = body.map((r) => ({ plate: cell(r, "plate"),
    chassis: cell(r, "chassis") }));
  return { kind, fileName: name, ok: true,
    fields: { vehicles: String(cars.length) }, missing: [],
    notes: checkVehicleList(cars, (col["chassis"] ?? -1) >= 0),
    confidence: "sure",
    basis: "Read from the rows of the sheet", rows: cars.length };
}

const unreadable = (kind: DocKind, name: string, basis: string)
  : BrokerReading => empty(kind, name, basis, isSheetKind(kind)
  ? [kind === "census" ? "members" : kind === "asset_schedule"
    ? "locations" : "vehicles"]
  : fieldsOf(kind).filter((d) => d.required).map((d) => d.key));

const isPdf = (b: Uint8Array): boolean => b[0] === 0x25 && b[1] === 0x50 &&
  b[2] === 0x44 && b[3] === 0x46;

export async function readBrokerDocument(kind: DocKind, file: FileIn,
  ctx: CheckCtx = { today: BROKER_TODAY }, inflate?: Inflate)
  : Promise<BrokerReading> {
  const { name, bytes } = file;
  if (bytes.length === 0) return unreadable(kind, name, "The file is empty.");
  if (isSheetKind(kind)) {
    const rows = await readRows(name, file.mime, bytes, inflate);
    return rows === null ? unreadable(kind, name, "This is not a CSV or " +
      "XLSX sheet. Please upload the sheet itself.")
      : readSheet(kind, name, rows);
  }
  if (isPng(bytes)) {
    const lines = sampleLines(bytes);
    return lines === null ? unreadable(kind, name, "This is a picture. " +
      "The demo reader reads only the sample pictures.")
      : readFromLines(kind, name, lines, ctx, "Read from a SAMPLE picture");
  }
  if (isPdf(bytes)) {
    const lines = await pdfLines(bytes, inflate);
    return lines === null ? unreadable(kind, name, "This PDF has no text " +
      "the demo reader can use (a scan, or protected).")
      : readFromLines(kind, name, lines, ctx, "Read from the text of the PDF");
  }
  return unreadable(kind, name, "This is a picture or another kind of " +
    "file. The demo reader reads only the sample files and text PDFs.");
}

/** Which paper a file is, from its heading; null when it does not say. */
export async function detectKind(file: FileIn, inflate?: Inflate)
  : Promise<DocKind | null> {
  const { bytes } = file;
  const lines = isPng(bytes) ? sampleLines(bytes)
    : isPdf(bytes) ? await pdfLines(bytes, inflate) : null;
  return lines === null ? null : headingOf(lines);
}
