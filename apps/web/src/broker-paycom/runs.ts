import { fils } from "@payroll/engine";
import type { PastRunView, PayView } from "../pay/types";
import { plusCommission } from "./explainplus";
import { EARNING_LABEL, MONTH_WORD, totalOf } from "./model";
import type { PayComAdded } from "./state";

/**
 * The run list (Pay, Past runs) and its October record, with the
 * commission on the run being prepared: its gross, net, change on
 * September, the people's rows and the workings. The same object comes
 * back while none is added.
 */
const WHY = `${EARNING_LABEL} from ${MONTH_WORD} statements`;
const cache = new WeakMap<PayView, WeakMap<PayComAdded, PayView>>();

function runWith(r: PastRunView, added: PayComAdded): PastRunView {
  const by = new Map(added.lines.map((l) => [l.employeeId,
    BigInt(l.amount)]));
  const sum = BigInt(totalOf(added.lines));
  const seen = new Set(r.changes.map((c) => c.employeeId));
  return { ...r, gross: fils(r.gross + sum), net: fils(r.net + sum),
    change: r.change === null ? null : r.change + sum,
    slips: r.slips.map((x) => {
      const a = by.get(x.employeeId);
      return a === undefined ? x : { ...x, gross: fils(x.gross + a),
        net: fils(x.net + a) };
    }),
    changes: [...r.changes.map((c) => {
      const a = by.get(c.employeeId);
      return a === undefined ? c : { ...c, change: c.change + a,
        reasons: [...c.reasons, WHY] };
    }), ...r.slips.filter((x) => by.has(x.employeeId) &&
      !seen.has(x.employeeId)).map((x) => ({ employeeId: x.employeeId,
      name: x.name, change: by.get(x.employeeId)!, reasons: [WHY] }))],
    explanation: plusCommission(r.explanation, sum),
    grossExplanation: plusCommission(r.grossExplanation, sum),
    changeExplanation: r.changeExplanation === null ? null
      : plusCommission(r.changeExplanation, sum) };
}

export function payWithCommission(pay: PayView,
  added: PayComAdded | null): PayView {
  if (added === null || added.lines.length === 0) return pay;
  const byAdded = cache.get(pay) ?? new WeakMap<PayComAdded, PayView>();
  cache.set(pay, byAdded);
  const hit = byAdded.get(added);
  if (hit !== undefined) return hit;
  const view = { ...pay, runs: pay.runs.map((r) => r.paid ? r
    : runWith(r, added)) };
  byAdded.set(added, view);
  return view;
}
