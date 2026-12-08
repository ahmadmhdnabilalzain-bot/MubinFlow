import { fils } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { ExtrasSource } from "../demo/data/payroll-extras-types";
import { plusCommission } from "./explainplus";
import { EARNING_LABEL } from "./model";
import type { PayComAdded } from "./state";
import { aed, laidOf } from "./tailfmt";

/**
 * The payroll tools that work from the package's October run (the
 * element report, the journal view, the analysis builder's payroll
 * history and the what-if) with the commission on it. The same object
 * comes back while none is added.
 */
const cache = new WeakMap<ExtrasSource, WeakMap<PayComAdded,
  ExtrasSource>>();
const SALARY = /^Net pay to the /;
const HELD = /^Net pay held out of the /;

export function extrasWithCommission(x: ExtrasSource,
  added: PayComAdded | null, data: DemoData): ExtrasSource {
  if (added === null || added.lines.length === 0) return x;
  const byAdded = cache.get(x) ?? new WeakMap<PayComAdded, ExtrasSource>();
  cache.set(x, byAdded);
  const hit = byAdded.get(added);
  if (hit !== undefined) return hit;
  const k = laidOf(added, data);
  const sum = BigInt(k.sum);
  const elements = { ...x.elements,
    rows: [...x.elements.rows.filter((r) => r.code !== "commission"), {
      code: "commission", label: EARNING_LABEL, type: "earning" as const,
      october: k.sum, september: fils(0n), change: k.sum,
      people: added.lines.length, computed: false,
      display: { october: aed(sum), september: aed(0n), change: aed(sum),
        people: String(added.lines.length) } }],
    earningsOctober: fils(x.elements.earningsOctober + sum) };
  const journal: ExtrasSource["journal"] = (ibans) => {
    const j = x.journal(ibans);
    const credit = (l: (typeof j.lines)[number]) => SALARY.test(l.account)
      ? aed2(l, BigInt(k.inFile)) : HELD.test(l.account)
        ? aed2(l, BigInt(k.held)) : l;
    const debits = [...k.byDept].map(([department, a]) => ({
      side: "debit" as const, account: `Salary cost: ${EARNING_LABEL}`,
      department, amount: fils(a), display: aed(a) }));
    const lines = [...j.lines.filter((l) => l.side === "debit"), ...debits,
      ...j.lines.filter((l) => l.side === "credit").map(credit)];
    return { ...j, lines, debits: fils(j.debits + sum),
      credits: fils(j.credits + sum) };
  };
  const view: ExtrasSource = { ...x,
    beforeCommission: x.beforeCommission ?? x, elements,
    elementsExplain: plusCommission(x.elementsExplain, sum),
    journal,
    datasets: x.datasets.map((d) => {
      if (d.id !== "payroll") return d;
      const oct = d.rows.find((r) => /^Oct/.test(r.dims["month"] ?? ""))
        ?.dims["month"];
      return oct === undefined ? d : { ...d, rows: [...d.rows,
        ...[...k.byDept].map(([department, a]) => ({
          dims: { month: oct, department },
          values: { gross: a, net: a, payslips: 0n } }))] };
    }),
    whatIf: (w, ibans) => {
      const r = x.whatIf(w, ibans);
      const up = (f: typeof r.run.before) => ({ ...f,
        gross: fils(f.gross + sum), net: fils(f.net + sum),
        inFile: fils(f.inFile + BigInt(k.inFile)) });
      return { ...r, run: { before: up(r.run.before),
        after: up(r.run.after) } };
    } };
  view.analyse = (id, dim, measure) => {
    const ds = view.datasets.find((d) => d.id === id) ?? view.datasets[0]!;
    const base = x.analyse(id, dim, measure);
    if (ds.id !== "payroll" || (measure !== "gross" && measure !== "net")) {
      return base;
    }
    return reanalyse(ds, dim, measure, base);
  };
  byAdded.set(added, view);
  return view;
}

const aed2 = <T extends { amount: bigint; display: string }>(l: T,
  add: bigint): T => ({ ...l, amount: fils(l.amount + add),
  display: aed(l.amount + add) });

/** The package's own grouping, over the rows with commission in. */
function reanalyse(ds: ExtrasSource["datasets"][number], dim: string,
  measure: string, base: ReturnType<ExtrasSource["analyse"]>) {
  const groups = new Map<string, bigint>();
  for (const r of ds.rows) {
    const key = r.dims[dim] ?? "";
    groups.set(key, (groups.get(key) ?? 0n) + (r.values[measure] ?? 0n));
  }
  const rows = base.rows.map((r) => {
    const value = groups.get(r.label) ?? r.value;
    return { ...r, value, display: aed(value) };
  });
  const total = rows.reduce((n, r) => n + r.value, 0n);
  return { ...base, rows, total, totalDisplay: aed(total) };
}
