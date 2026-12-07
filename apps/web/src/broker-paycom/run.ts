import { fils, type Fils } from "@payroll/engine";
import { money, type Explanation } from "../components/explain/types";
import type { PersonRow, RunDetail } from "../demo/data/run-types";
import { commissionFile } from "./file";
import { EARNING_LABEL, MONTH_WORD, totalOf } from "./model";
import type { PayComLine } from "./state";

/**
 * Commission on the October pay run, as a line per person. The pay
 * run's detail is built from the company's records (and holds and
 * splits, demo/useRunDetail.ts); the engine has no commission input,
 * so what is added here is a plain earning: gross and net go up by the
 * share, deductions do not move. Nothing is touched while no
 * commission has been added (the same object comes back), so the bank's
 * pay run, payslips and figures are the ones the package builds. The
 * salary file follows the run (file.ts).
 */
const WHY = `${EARNING_LABEL} from ${MONTH_WORD} statements`;

const strip = (e: Explanation): Explanation["steps"] =>
  e.steps.map(({ op: _op, ...rest }) => rest);

/** The explanation with the commission as one more add-up step. */
function withCommission(e: Explanation, before: Fils, sum: Fils,
  label: string): Explanation {
  const after = fils(before + sum);
  return { ...e, result: { ...e.result, value: money(after) },
    summary: `${e.summary} It includes the commission added from the ` +
      `${MONTH_WORD} statements.`,
    steps: [...strip(e),
      { text: `${label} before commission`, value: money(before),
        op: "add" },
      { text: WHY, value: money(sum), op: "add" },
      { text: label, value: money(after), op: "total" }] };
}

const amountOf = (e: Explanation): Fils => {
  const v = e.result.value;
  return v.kind === "money" ? v.fils : fils(0n);
};

export function applyCommission(d: RunDetail,
  lines: readonly PayComLine[] | null): RunDetail {
  if (lines === null || lines.length === 0) return d;
  const by = new Map(lines.map((l) => [l.employeeId, BigInt(l.amount)]));
  const sum = totalOf(lines);
  const explain = { ...d.explain };
  const people = d.people.map((p): PersonRow => {
    const add = by.get(p.id);
    if (add === undefined) return p;
    const e = explain[p.explainId];
    if (e !== undefined) {
      explain[p.explainId] = { ...e,
        result: { ...e.result, value: money(fils(p.net + add)) },
        steps: [...e.steps, { text: WHY, value: money(fils(add)) },
          { text: "Net pay with commission",
            value: money(fils(p.net + add)) }] };
    }
    return { ...p, gross: fils(p.gross + add), net: fils(p.net + add),
      change: fils(p.change + add), significant: true,
      reasons: [...p.reasons, `${WHY}: AED ${(Number(add) / 100)
        .toLocaleString("en-GB", { minimumFractionDigits: 2 })}`] };
  });
  for (const id of ["run:gross", "run:net"]) {
    const e = explain[id];
    if (e === undefined) continue;
    explain[id] = withCommission(e, amountOf(e), sum,
      id === "run:gross" ? "Gross pay" : "Net pay");
  }
  // The salary file carries the same commission on each person's own
  // line (file.ts), so the file and the run say the same thing.
  const file = commissionFile(d.file, d.people, lines);
  return { ...d, people, explain, file,
    register: d.register.map((r) => ({ ...r, total: file.total })),
    totals: { ...d.totals, gross: fils(d.totals.gross + sum),
      net: fils(d.totals.net + sum),
      employerCost: fils(d.totals.employerCost + sum) } };
}
