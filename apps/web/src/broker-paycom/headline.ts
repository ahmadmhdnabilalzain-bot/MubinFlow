import { fils, type Fils } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import { keepBase } from "../demo/sign-in";
import type { PayComAdded } from "./state";
import { totalOf } from "./model";

/**
 * The pay run's headline figures with the commission laid on them, the
 * same way a salary hold or a split is laid (payfx/hold.ts): Sign,
 * Check, Fix and Pay read the headline, and the run (run.ts) already
 * says the commission is in the pay. Gross, net and employer cost go up
 * by the whole commission; the salary file's total goes up by the
 * commission of the people who are in the file (held out, they are not
 * paid by it). The same object comes back while none is added, so no
 * other company, and never the bank, reads anything different.
 */
const cache = new WeakMap<DemoData, WeakMap<PayComAdded, DemoData>>();

/** The commission of the people whose pay is in the salary file. */
export function inFileOf(d: DemoData, added: PayComAdded): Fils {
  return totalOf(added.lines.filter((l) => {
    const slip = d.people.payslip(l.employeeId);
    return slip !== null && slip.held === null;
  }));
}

export function withCommission(d: DemoData,
  added: PayComAdded | null): DemoData {
  if (added === null || added.lines.length === 0) return d;
  const byAdded = cache.get(d) ?? new WeakMap<PayComAdded, DemoData>();
  cache.set(d, byAdded);
  const hit = byAdded.get(added);
  if (hit !== undefined) return hit;
  const all = totalOf(added.lines);
  const view: DemoData = { ...d, headline: () => {
    const h = d.headline();
    return { ...h, grossTotalFils: fils(h.grossTotalFils + all),
      netTotalFils: fils(h.netTotalFils + all),
      employerCostFils: fils(h.employerCostFils + all),
      sifTotalFils: fils(h.sifTotalFils + inFileOf(d, added)) };
  } };
  keepBase(view, d);
  byAdded.set(added, view);
  return view;
}
