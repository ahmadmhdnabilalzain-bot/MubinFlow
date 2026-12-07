import { crc32 } from "../lib/xlsx";

/**
 * A SAMPLE picture carries the words it shows inside a private PNG chunk
 * ("mfSm"). The demo reader reads that chunk by its bytes, never by the
 * file name; a real photo has no such chunk and is not read, and the
 * screen says so. The chunk is ancillary and safe to copy, so a viewer
 * ignores it and metadata stripping leaves it alone.
 */
const SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
export const CHUNK = "mfSm";

const u32 = (n: number): number[] => [(n >>> 24) & 255, (n >>> 16) & 255,
  (n >>> 8) & 255, n & 255];
const type4 = (s: string): number[] => [...s].map((c) => c.charCodeAt(0));

export const isPng = (b: Uint8Array): boolean =>
  SIG.every((x, i) => b[i] === x);

/** One chunk: length, type, data, CRC over type and data. */
export function chunk(type: string, data: Uint8Array): Uint8Array {
  const body = new Uint8Array(4 + data.length);
  body.set(type4(type));
  body.set(data, 4);
  const out = new Uint8Array(12 + data.length);
  out.set(u32(data.length));
  out.set(body, 4);
  out.set(u32(crc32(body) >>> 0), 8 + data.length);
  return out;
}

/** The picture with the sample's lines written into it, after IHDR. */
export function withSampleLines(png: Uint8Array, lines: readonly string[])
  : Uint8Array {
  if (!isPng(png)) return png;
  const at = 8 + 12 + new DataView(png.buffer, png.byteOffset)
    .getUint32(8);
  const c = chunk(CHUNK, new TextEncoder().encode(lines.join("\n")));
  const out = new Uint8Array(png.length + c.length);
  out.set(png.subarray(0, at));
  out.set(c, at);
  out.set(png.subarray(at), at + c.length);
  return out;
}

/** The lines inside a sample picture, or null for any other file. */
export function sampleLines(png: Uint8Array): string[] | null {
  if (!isPng(png)) return null;
  const v = new DataView(png.buffer, png.byteOffset, png.length);
  let at = 8;
  while (at + 12 <= png.length) {
    const len = v.getUint32(at);
    const type = String.fromCharCode(...png.subarray(at + 4, at + 8));
    if (type === CHUNK && at + 12 + len <= png.length) {
      return new TextDecoder().decode(png.subarray(at + 8, at + 8 + len))
        .split("\n");
    }
    if (type === "IEND") return null;
    at += 12 + len;
  }
  return null;
}
