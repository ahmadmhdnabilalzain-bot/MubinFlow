import { fils } from "@payroll/engine";
import { sumExplain } from "../components/explain/sum";
import { money, type Explanation } from "../components/explain/types";
import type { ReportsSource, VarianceView } from "../reports/types";
import { plusCommission } from "./explainplus";
import { EARNING_LABEL, totalOf } from "./model";
import type { PayComAdded } from "./state";

/**
 * The Trend and Variance reports (and everything else that reads the
 * report source) with the commission on the added month: its gross and
 * net, the year's gross, the change on the month before, and the
 * workings. The same object comes back while none is added.
 */
const cache = new WeakMap<ReportsSource, WeakMap<PayComAdded,
  ReportsSource>>();

/** The variance working: one more cause, and every figure after it. */
function varianceExplain(e: Explanation, sum: bigint, label: string,
  change: bigint, now: bigint): Explanation {
  const plus = plusCommission(e, sum, EARNING_LABEL);
  const first = plus.steps.findIndex((x) => x.op === "total");
  const swap = (x: Explanation["steps"][number], i: number) => {
    if (i <= first || x.value === undefined) return x;
    if (x.text === "Change in gross") {
      return { ...x, value: money(fils(change)) };
    }
    return x.text === `${label} gross` ? { ...x,
      value: money(fils(now)) } : x;
  };
  return { ...plus, steps: plus.steps.map(swap),
    inputs: plus.inputs.map((x) => x.label === `${label} gross`
      ? { ...x, value: money(fils(now)) } : x) };
}

function varianceWith(v: VarianceView, added: PayComAdded,
  nameOf: (id: string) => string): VarianceView {
  const sum = BigInt(totalOf(added.lines));
  const grossNow = fils(v.grossNow + sum);
  const grossChange = fils(v.grossChange + sum);
  const who = added.lines.map((l) => nameOf(l.employeeId));
  const cause = sumExplain({ id: `driver:${v.month}:commission`,
    title: EARNING_LABEL, subject: v.explanation.subject,
    summary: "The commission HR added to this pay run, person by person, " +
      "added up.", resultLabel: "Change in gross",
    parts: added.lines.map((l) => ({ text: nameOf(l.employeeId),
      value: money(fils(BigInt(l.amount))) })),
    scope: v.explanation.scope });
  return { ...v, grossNow, grossChange,
    netChange: fils(v.netChange + sum),
    drivers: [...v.drivers, { key: "commission", label: EARNING_LABEL,
      people: who, amount: fils(sum) }],
    explanation: varianceExplain(v.explanation, sum, v.monthLabel,
      grossChange, grossNow),
    driverExplain: { ...v.driverExplain, commission: cause } };
}

export function reportsWithCommission(src: ReportsSource,
  added: PayComAdded | null, nameOf: (id: string) => string)
  : ReportsSource {
  if (added === null || added.lines.length === 0) return src;
  const row = src.months.find((m) => m.month === added.month);
  if (row === undefined) return src;
  const byAdded = cache.get(src) ?? new WeakMap<PayComAdded,
    ReportsSource>();
  cache.set(src, byAdded);
  const hit = byAdded.get(added);
  if (hit !== undefined) return hit;
  const sum = BigInt(totalOf(added.lines));
  const explain = { ...src.explain };
  for (const id of [`trend:${added.month}`, `trend-net:${added.month}`,
    "trend:total"]) {
    const e = explain[id];
    if (e !== undefined) explain[id] = plusCommission(e, sum);
  }
  const view: ReportsSource = { ...src,
    months: src.months.map((m) => m.month !== added.month ? m
      : { ...m, gross: fils(m.gross + sum), net: fils(m.net + sum) }),
    grossTotal: fils(src.grossTotal + sum), explain,
    variance: (m, a) => {
      const v = src.variance(m, a);
      return m === added.month ? varianceWith(v, added, nameOf) : v;
    } };
  byAdded.set(added, view);
  return view;
}
