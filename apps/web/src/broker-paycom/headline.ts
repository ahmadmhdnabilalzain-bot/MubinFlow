import { fils, type Fils } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import { keepBase } from "../demo/sign-in";
import type { PayComAdded } from "./state";
import { totalOf } from "./model";
import { slipExplain, slipWith } from "./slip";
import { commissionRecon } from "./recon";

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
  const inFile = inFileOf(d, added);
  const byPerson = new Map(added.lines.map((l) => [l.employeeId, l]));
  const bySlip = new Map(added.lines.flatMap((l) => {
    const slip = d.people.payslip(l.employeeId);
    return slip === null ? [] : [[slip.id, { l, slip }] as const];
  }));
  const view: DemoData = { ...d, headline: () => {
    const h = d.headline();
    // Net pay is the file plus what is held out: a person held out of
    // the file keeps their commission in the held amount.
    return { ...h, grossTotalFils: fils(h.grossTotalFils + all),
      netTotalFils: fils(h.netTotalFils + all),
      employerCostFils: fils(h.employerCostFils + all),
      sifTotalFils: fils(h.sifTotalFils + inFile),
      heldNetFils: fils(h.heldNetFils + all - inFile) };
  },
  people: { ...d.people,
    payslip: (id) => {
      const slip = d.people.payslip(id);
      return slip === null ? slip : slipWith(slip, byPerson.get(id));
    },
    explain: (slipId, traceId, label, lang) => {
      const base = () => d.people.explain(slipId, traceId, label, lang);
      const hit = bySlip.get(slipId);
      return hit === undefined ? base() : slipExplain(hit.slip, hit.l,
        d.employee(hit.l.employeeId).name[lang], traceId, base);
    } },
  // The pay run's own decision card (Home, Approvals) is the run's net:
  // the same total as the tile, not the figure before the commission.
  approvalsInbox: () => d.approvalsInbox().map((a) => a.kind === "pay-run"
    && a.amountFils !== null
    ? { ...a, amountFils: fils(a.amountFils + all) } : a),
  departments: () => d.departments().map((r) => {
    const add = added.lines.filter((l) => d.employee(l.employeeId)
      .department.en === r.name.en);
    return add.length === 0 ? r : { ...r,
      costFils: fils(r.costFils + totalOf(add)) };
  }),
  recon: commissionRecon(d.recon, added) };
  keepBase(view, d);
  byAdded.set(added, view);
  return view;
}
