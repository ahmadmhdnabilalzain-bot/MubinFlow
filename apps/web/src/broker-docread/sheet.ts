import { parseCsv } from "../lib/csv";
import { readZip } from "../docread/zip";
import type { Inflate } from "../docread/inflate";

/**
 * A spreadsheet as rows of text: CSV, or the first sheet of an XLSX
 * (a zip of XML). Formulas are not evaluated and nothing is executed:
 * the text of each cell is all that is taken.
 */
export type Rows = string[][];

const decode = (b: Uint8Array): string => new TextDecoder().decode(b);
const unxml = (s: string): string => s.replace(/<[^>]+>/g, "")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
  .replace(/&apos;/g, "'").replace(/&amp;/g, "&");

const colIndex = (ref: string): number => {
  let n = 0;
  for (const c of ref.replace(/[^A-Z]/g, "")) n = n * 26 + c.charCodeAt(0) - 64;
  return n - 1;
};

export const isXlsx = (name: string, bytes: Uint8Array): boolean =>
  /\.xlsx$/i.test(name) && bytes.length > 3 && bytes[0] === 0x50;

export const isCsv = (name: string, mime: string): boolean =>
  /\.csv$/i.test(name) || mime === "text/csv";

export async function readXlsx(bytes: Uint8Array,
  inflate?: Inflate): Promise<Rows | null> {
  const z = inflate === undefined ? await readZip(bytes)
    : await readZip(bytes, inflate);
  if (!z.ok) return null;
  const sheet = z.files.find((f) => /^xl\/worksheets\/sheet1\.xml$/i
    .test(f.name)) ?? z.files.find((f) => /^xl\/worksheets\/.*\.xml$/i
    .test(f.name));
  if (sheet === undefined) return null;
  const sst = z.files.find((f) => f.name === "xl/sharedStrings.xml");
  const shared = sst === undefined ? [] : [...decode(sst.bytes)
    .matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => unxml(m[1]!));
  const rows: Rows = [];
  const ROW = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  for (const r of decode(sheet.bytes).matchAll(ROW)) {
    const row: string[] = [];
    const CELL = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    for (const c of r[1]!.matchAll(CELL)) {
      const attrs = c[1]!;
      const ref = /\br="([A-Z]+)\d+"/.exec(attrs)?.[1] ?? "";
      const type = /\bt="(\w+)"/.exec(attrs)?.[1] ?? "";
      const body = c[2] ?? "";
      const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1] ?? "";
      const text = type === "s" ? shared[Number(v)] ?? ""
        : type === "inlineStr" ? unxml(/<is>([\s\S]*?)<\/is>/.exec(body)?.[1]
          ?? "") : unxml(v);
      row[ref === "" ? row.length : colIndex(ref)] = text;
    }
    rows.push(Array.from(row, (x) => x ?? ""));
  }
  return rows;
}

export async function readRows(name: string, mime: string,
  bytes: Uint8Array, inflate?: Inflate): Promise<Rows | null> {
  if (isXlsx(name, bytes)) return readXlsx(bytes, inflate);
  if (isCsv(name, mime)) return parseCsv(decode(bytes));
  return null;
}

/** The index of each wanted column, found by its header text. */
export function columns<K extends string>(header: readonly string[],
  want: Record<K, readonly string[]>): Record<K, number> {
  const out = {} as Record<K, number>;
  const h = header.map((x) => x.trim().toLowerCase());
  for (const k of Object.keys(want) as K[]) {
    out[k] = h.findIndex((x) => want[k].includes(x));
  }
  return out;
}

/** The row that holds the headers: the first with at least two known. */
export function headerRow(rows: Rows, known: readonly string[]): number {
  const i = rows.findIndex((r) => r.filter((c) => known.includes(
    c.trim().toLowerCase())).length >= 2);
  return i < 0 ? 0 : i;
}

