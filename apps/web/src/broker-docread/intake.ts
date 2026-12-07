import { isZip, readZip } from "../docread/zip";
import type { Inflate } from "../docread/inflate";
import { isSheetKind, type DocKind } from "./kinds";
import { detectKind, readBrokerDocument } from "./read";
import type { BrokerReading, CheckCtx, FileIn } from "./types";

/**
 * Files in, readings out. A zip bundle is opened and each paper inside
 * is read as the paper its heading says it is (the chosen kind when a
 * file does not say). Papers read earlier in the same call are given to
 * the later ones, so a card and its test certificate in one bundle are
 * compared. A file that cannot be opened is listed, never dropped.
 */
export interface Intake { readings: BrokerReading[]; skipped: string[] }

export async function intake(kind: DocKind, files: readonly FileIn[],
  ctx: CheckCtx, inflate?: Inflate): Promise<Intake> {
  const flat: { file: FileIn; bundled: boolean }[] = [];
  const skipped: string[] = [];
  for (const f of files) {
    if (isZip(f.bytes) || /\.zip$/i.test(f.name)) {
      const z = await readZip(f.bytes, inflate);
      if (!z.ok) { skipped.push(`${f.name}: ${z.message}`); continue; }
      skipped.push(...z.skipped.map((s) => `${s.name}: ${s.why}`));
      for (const e of z.files) flat.push({ bundled: true, file: {
        name: e.name.split("/").pop() ?? e.name, mime: "",
        bytes: e.bytes } });
    } else flat.push({ file: f, bundled: false });
  }
  const readings: BrokerReading[] = [];
  const others: CheckCtx["others"] = { ...ctx.others };
  for (const { file, bundled } of flat.slice(0, 40)) {
    const seen = bundled ? await detectKind(file, inflate) : null;
    const k = seen ?? (bundled && /\.(csv|xlsx)$/i.test(file.name)
      && !isSheetKind(kind) ? "census" : kind);
    const r = await readBrokerDocument(k, file, { ...ctx, others }, inflate);
    if (r.ok) others[k] = r.fields;
    readings.push(r);
  }
  return { readings, skipped };
}
