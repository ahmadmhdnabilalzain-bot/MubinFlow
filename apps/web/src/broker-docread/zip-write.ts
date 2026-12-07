import { crc32 } from "../lib/xlsx";

/**
 * A zip of files, stored (not compressed), for the sample pack. The
 * other zip writer in the app takes text; the pack holds pictures and
 * PDFs, so this one takes bytes. DOS date 1 January 2026, fixed, so the
 * same pack is always the same bytes.
 */
export interface ZipIn { name: string; bytes: Uint8Array }

const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;

const le = (n: number, bytes: number): number[] =>
  Array.from({ length: bytes }, (_, i) => (n >>> (8 * i)) & 255);

export function zipFiles(files: readonly ZipIn[]): Uint8Array {
  const parts: number[][] = [];
  const central: number[][] = [];
  const data: Uint8Array[] = [];
  let at = 0;
  for (const f of files) {
    const name = [...new TextEncoder().encode(f.name)];
    const crc = crc32(f.bytes) >>> 0;
    const head = [...le(0x04034b50, 4), ...le(20, 2), ...le(0x800, 2),
      ...le(0, 2), ...le(DOS_TIME, 2), ...le(DOS_DATE, 2), ...le(crc, 4),
      ...le(f.bytes.length, 4), ...le(f.bytes.length, 4),
      ...le(name.length, 2), ...le(0, 2), ...name];
    central.push([...le(0x02014b50, 4), ...le(20, 2), ...le(20, 2),
      ...le(0x800, 2), ...le(0, 2), ...le(DOS_TIME, 2), ...le(DOS_DATE, 2),
      ...le(crc, 4), ...le(f.bytes.length, 4), ...le(f.bytes.length, 4),
      ...le(name.length, 2), ...le(0, 2), ...le(0, 2), ...le(0, 2),
      ...le(0, 2), ...le(0, 4), ...le(at, 4), ...name]);
    parts.push(head);
    data.push(f.bytes);
    at += head.length + f.bytes.length;
  }
  const dir = central.flat();
  const end = [...le(0x06054b50, 4), ...le(0, 2), ...le(0, 2),
    ...le(files.length, 2), ...le(files.length, 2), ...le(dir.length, 4),
    ...le(at, 4), ...le(0, 2)];
  const chunks: Uint8Array[] = [];
  parts.forEach((h, i) => { chunks.push(Uint8Array.from(h), data[i]!); });
  chunks.push(Uint8Array.from(dir), Uint8Array.from(end));
  const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}
