import { fils } from "@payroll/engine";
import { money } from "../components/explain/types";
import type { DemoData } from "../demo/data/types";
import type { CostSource } from "../reports/cost/source";
import type { AuditData } from "../reports/inspection/data";
import type { PlanningSource } from "../reports/planning/source";
import type { PayComAdded } from "./state";
import { aed, laidOf } from "./tailfmt";

/**
 * The employer cost report, the cost budget and its forecast, and the
 * inspection pack's payroll register with the commission on the
 * October run. Each returns the same object while none is added.
 */
const memo = <S extends object>() =>
  new WeakMap<S, WeakMap<PayComAdded, S>>();
const costs = memo<CostSource>();
const plans = memo<PlanningSource>();
const audits = memo<AuditData>();

function once<S extends object>(m: WeakMap<S, WeakMap<PayComAdded, S>>,
  src: S, added: PayComAdded, make: () => S): S {
  const by = m.get(src) ?? new WeakMap<PayComAdded, S>();
  m.set(src, by);
  const hit = by.get(added);
  if (hit !== undefined) return hit;
  const view = make();
  by.set(added, view);
  return view;
}

const ready = (added: PayComAdded | null): added is PayComAdded =>
  added !== null && added.lines.length > 0;

export function costWithCommission(src: CostSource,
  added: PayComAdded | null, data: DemoData): CostSource {
  if (!ready(added)) return src;
  return once(costs, src, added, () => {
    const k = laidOf(added, data);
    const sum = BigInt(k.sum);
    const c = src.cost;
    const partial = fils(c.partialTotal + sum);
    const cost = { ...c, gross: fils(c.gross + sum), partialTotal: partial,
      rows: c.rows.map((r) => {
        const a = k.byPerson.get(r.employeeId);
        if (a === undefined) return r;
        const gross = fils(r.gross + a);
        const emp = r.employer.status === "computed" ? r.employer.amount
          : null;
        return { ...r, gross, display: { ...r.display, gross: aed(gross),
          total: emp === null ? `${aed(gross)} plus pension: Not computed`
            : aed(gross + emp) } };
      }),
      byDepartment: c.byDepartment.map((d) => {
        const a = k.byDept.get(d.departmentText);
        if (a === undefined) return d;
        const gross = fils(d.gross + a);
        return { ...d, gross, display: { ...d.display, gross: aed(gross),
          total: aed(gross + d.employerComputed) } };
      }),
      display: { ...c.display, gross: aed(c.gross + sum),
        partialTotal: aed(partial), headline: `${aed(partial)}, partial` } };
    const e = src.costExplain;
    const at = e.steps.findIndex((x) => x.op === "total");
    const steps = e.steps.map((x, i) => {
      if (x.value === undefined || x.value.kind !== "money") return x;
      const up = { ...x, value: money(fils(x.value.fils + sum)) };
      if (i === at && x.op === "total") return up;
      const dept = [...k.byDept].find(([d]) => x.text.startsWith(`${d} (`));
      if (dept !== undefined && i < at) {
        return { ...x, value: money(fils(x.value.fils + dept[1])) };
      }
      return x.text === "Gross pay" || x.text.startsWith("Gross plus")
        ? up : x;
    });
    return { ...src, cost, costExplain: { ...e, steps,
      result: { ...e.result, value: money(partial) } } };
  });
}

export function planningWithCommission(src: PlanningSource,
  added: PayComAdded | null, data: DemoData): PlanningSource {
  if (!ready(added)) return src;
  return once(plans, src, added, () => {
    const k = laidOf(added, data);
    const sum = BigInt(k.sum);
    const oct = src.budget.months.filter((m) => m.kind === "actual")
      .at(-1);
    if (oct === undefined) return src;
    const row = (r: PlanningSource["budget"]["rows"][number], a: bigint) =>
      a === 0n ? r : { ...r, months: r.months.map((m) => m.month !== oct
        .month ? m : { ...m, amount: fils(m.amount + a),
        difference: fils(m.difference + a) }),
      actualToDate: fils(r.actualToDate + a),
      yearEnd: fils(r.yearEnd + a),
      display: { ...r.display, actualToDate: aed(r.actualToDate + a),
        yearEnd: aed(r.yearEnd + a) } };
    const b = src.budget;
    const bridge = b.bridge.map((x, i) => i > 0 ? x : { ...x,
      fromAmount: fils(x.fromAmount + sum),
      drivers: [...x.drivers, { label: "Commission added in October, " +
        "not repeated", amount: fils(-sum), people: added.lines.map((l) =>
        data.employee(l.employeeId).name.en) }] });
    return { ...src, budget: { ...b, total: row(b.total, sum),
      rows: b.rows.map((r) => row(r, k.byDept.get(r.departmentText) ?? 0n)),
      bridge } };
  });
}

export function auditWithCommission(src: AuditData,
  added: PayComAdded | null, data: DemoData): AuditData {
  if (!ready(added)) return src;
  return once(audits, src, added, () => {
    const k = laidOf(added, data);
    const sum = BigInt(k.sum);
    const key = src.months.at(-1)?.key;
    const pack = key === undefined ? undefined : src.packs[key];
    if (key === undefined || pack === undefined) return src;
    const r = pack.register;
    const name = new Map([...k.byPerson].map(([id, a]) => [
      data.employee(id).name.en, a]));
    const gross = fils(r.gross + sum);
    const net = fils(r.net + sum);
    const register = { ...r, gross, net, lines: r.lines.map((l) => {
      const a = name.get(l.name);
      return a === undefined ? l : { ...l, gross: fils(l.gross + a),
        net: fils(l.net + a), display: { gross: aed(l.gross + a),
          net: aed(l.net + a) } };
    }), display: { ...r.display, gross: aed(gross), net: aed(net) } };
    return { ...src, packs: { ...src.packs,
      [key]: { ...pack, register } } };
  });
}
