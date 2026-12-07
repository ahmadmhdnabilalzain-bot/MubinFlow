import { fils, type Fils } from "@payroll/engine";
import type { PersonRow, SalaryFile } from "../demo/data/run-types";
import type { PayComLine } from "./state";

/**
 * Commission in the salary file (BK3). The file the bank receives is
 * built from the company records and has no commission input, so the
 * run's pay (run.ts) and the file used to part ways once commission
 * was added. This lays each person's commission on THEIR OWN line of
 * the file, as variable pay on the salary (EDR) line, and moves the
 * control (SCR) line's total by what was laid: the line count does not
 * change, nothing is added or reordered. A person who is not in the
 * file (held out, no account) gets nothing in it, as their net pay is
 * not in the file either. Pure: whole fils, no clock, no screen.
 */

/** "66250.00" from whole fils (the file's own money text). */
export function fileMoney(v: Fils): string {
  const whole = v / 100n;
  const frac = String(v % 100n).padStart(2, "0");
  return `${String(whole)}.${frac}`;
}

/** The file's "66250.00" as whole fils. */
export function filsOfFileText(v: string): Fils {
  const [whole = "0", frac = "0"] = v.split(".");
  return fils(BigInt(whole) * 100n + BigInt(frac.padEnd(2, "0")
    .slice(0, 2)));
}

/** What a person is paid in commission by the file, by employee id. */
export function commissionByPerson(people: readonly PersonRow[],
  lines: readonly PayComLine[]): Map<string, bigint> {
  const inFile = new Set(people.filter((p) => p.inFile).map((p) => p.id));
  return new Map(lines.filter((l) => inFile.has(l.employeeId))
    .map((l) => [l.employeeId, BigInt(l.amount)]));
}

/** The commission the file carries (people in the file only). */
export const commissionInFile = (people: readonly PersonRow[],
  lines: readonly PayComLine[]): Fils =>
  fils([...commissionByPerson(people, lines).values()]
    .reduce((n, v) => n + v, 0n));

/**
 * The salary file with the commission laid on each person's line. The
 * same object comes back when nothing is laid (no commission, or none
 * of the five is in the file).
 */
export function commissionFile(file: SalaryFile,
  people: readonly PersonRow[], lines: readonly PayComLine[]): SalaryFile {
  const byId = commissionByPerson(people, lines);
  const byName = new Map(people.flatMap((p) => byId.has(p.id)
    ? [[p.name, byId.get(p.id)!] as const] : []));
  const lineOf = new Map(file.records.flatMap((r) => byName.has(r.name)
    ? [[r.line, byName.get(r.name)!] as const] : []));
  if (lineOf.size === 0) return file;
  let laid = 0n;
  let n = 0;
  const parts = file.text.split(/(\r?\n)/).map((part, i) => {
    if (i % 2 === 1 || part === "") return part;
    n += 1;
    const f = part.split(",");
    if (f[0] === "EDR" && lineOf.has(n)) {
      const add = lineOf.get(n)!;
      laid += add;
      f[8] = fileMoney(fils(filsOfFileText(f[8] ?? "0") + add));
      return f.join(",");
    }
    return part;
  });
  // The control line carries the total of the lines above it.
  const text = parts.map((part) => {
    if (!part.startsWith("SCR,")) return part;
    const f = part.split(",");
    f[7] = fileMoney(fils(filsOfFileText(f[7] ?? "0") + laid));
    return f.join(",");
  }).join("");
  return { ...file, total: fils(file.total + laid), text,
    records: file.records.map((r) => {
      const add = lineOf.get(r.line);
      return add === undefined ? r : { ...r,
        variable: fils(r.variable + add), total: fils(r.total + add) };
    }) };
}
