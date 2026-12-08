import { fils } from "@payroll/engine";
import { money, type Explanation } from "../components/explain/types";
import type { PayslipView } from "../demo/data/people-types";
import { lineWhy } from "./explain";
import { plusCommission } from "./explainplus";
import { EARNING_LABEL, MONTH_WORD } from "./model";
import type { PayComLine } from "./state";

/**
 * The commission on one person's October payslip (BK4): the same
 * figure the run, the file and the books carry, laid on the payslip so
 * its headline Net pay, Gross pay and "Net pay by month" bar agree with
 * the run. A Commission earning line is added, gross and net go up by
 * the share, deductions do not move. Pure: the same slip comes back
 * when there is no line for the person.
 */
export const WHY = `${EARNING_LABEL} from ${MONTH_WORD} statements`;

/** The trace id of the Commission line on a payslip. */
export const lineTraceId = (l: PayComLine): string =>
  `broker-paycom:line:${l.slot}`;

export function slipWith(slip: PayslipView, l: PayComLine | undefined)
  : PayslipView {
  if (l === undefined) return slip;
  if (slip.lines.some((x) => x.traceId === lineTraceId(l))) return slip;
  const add = BigInt(l.amount);
  return { ...slip, grossFils: fils(slip.grossFils + add),
    netFils: fils(slip.netFils + add),
    lines: [...slip.lines, { traceId: lineTraceId(l), group: "earning",
      engineLabel: EARNING_LABEL, kind: "commission", code: null,
      amountFils: fils(add) }] };
}

/**
 * A person's working with the commission as one more step. A working
 * that adds up (it has a total) takes the commission as an add step
 * before its first total, which and the result go up by it; one that
 * only lists steps gets the commission and the new figure listed.
 */
export function personExplain(e: Explanation, add: bigint,
  label: string): Explanation {
  if (e.steps.some((x) => x.op === "total")) {
    return plusCommission(e, add, WHY);
  }
  const v = e.result.value;
  const before = v.kind === "money" ? v.fils : fils(0n);
  const after = fils(before + add);
  return { ...e, result: { ...e.result, value: money(after) },
    steps: [...e.steps, { text: WHY, value: money(fils(add)) },
      { text: label, value: money(after) }] };
}

/** The explanation of a payslip figure when commission is on it. */
export function slipExplain(slip: PayslipView, l: PayComLine, name: string,
  traceId: string, base: () => Explanation): Explanation {
  // The Commission line is not a line of the package's payslip: its
  // working is ours, and the package is never asked for it.
  if (traceId === lineTraceId(l)) return lineWhy(l, name, undefined);
  const add = BigInt(l.amount);
  if (traceId === slip.netTraceId) {
    return personExplain(base(), add, "Net pay with commission");
  }
  if (traceId === slip.grossTraceId) {
    return personExplain(base(), add, "Gross pay with commission");
  }
  return base();
}
