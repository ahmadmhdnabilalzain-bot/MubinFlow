import { fils, type Fils } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import { totalOf } from "./model";
import type { PayComAdded, PayComLine } from "./state";

/** "AED 7,547.44", the way the package's own display text reads. */
export const aed = (f: bigint): string => `AED ${(Number(f) / 100)
  .toLocaleString("en-GB", { minimumFractionDigits: 2,
    maximumFractionDigits: 2 })}`;

/** What the added commission is, for the readers that build their
 * figures from the package: the total, and per person and department. */
export interface Laid {
  sum: Fils;
  inFile: Fils;
  held: Fils;
  /** Commission per department name (English). */
  byDept: Map<string, bigint>;
  /** Commission per person. */
  byPerson: Map<string, bigint>;
  lines: readonly PayComLine[];
}

export function laidOf(added: PayComAdded, data: DemoData): Laid {
  const byDept = new Map<string, bigint>();
  const byPerson = new Map<string, bigint>();
  let held = 0n;
  for (const l of added.lines) {
    const a = BigInt(l.amount);
    const dept = data.employee(l.employeeId).department.en;
    byDept.set(dept, (byDept.get(dept) ?? 0n) + a);
    byPerson.set(l.employeeId, a);
    if (data.people.payslip(l.employeeId)?.held !== null) held += a;
  }
  const sum = totalOf(added.lines);
  return { sum, held: fils(held), inFile: fils(BigInt(sum) - held),
    byDept, byPerson, lines: added.lines };
}
