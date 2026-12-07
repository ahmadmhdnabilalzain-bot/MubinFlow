import { fils } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { MoreSource } from "../reports/more/source";
import { plusCommission } from "./explainplus";
import { totalOf } from "./model";
import type { PayComAdded } from "./state";

/**
 * The owner brief and the board pack with the commission on the
 * October run: the rows that are the run's gross, net, the year's
 * gross and the partial cost, their workings, and the largest
 * department. The same object comes back while none is added.
 */
const cache = new WeakMap<MoreSource, WeakMap<PayComAdded, MoreSource>>();

/** The measures that are the run (or the year) with October in them. */
const RUN_ROWS = new Set(["Gross pay, January to October",
  "October gross pay", "October net pay",
  "Gross plus employer cost we can work out"]);
const TOP = "Largest department by gross pay";

export function moreWithCommission(src: MoreSource,
  added: PayComAdded | null, data: DemoData): MoreSource {
  if (added === null || added.lines.length === 0) return src;
  const byAdded = cache.get(src) ?? new WeakMap<PayComAdded, MoreSource>();
  cache.set(src, byAdded);
  const hit = byAdded.get(added);
  if (hit !== undefined) return hit;
  const sum = BigInt(totalOf(added.lines));
  const top = [...data.departments()].sort((a, b) =>
    a.costFils > b.costFils ? -1 : 1)[0];
  const rows = src.board.rows.map((r) => {
    if (r.amount !== null && RUN_ROWS.has(r.measure)) {
      return { ...r, amount: fils(r.amount + sum) };
    }
    return r.measure === TOP && top !== undefined ? { ...r,
      amount: top.costFils, note: top.name.en } : r;
  });
  const sameTop = (i: number): boolean =>
    rows[i]!.note === src.board.rows[i]!.note;
  const explainOf = (i: number) => {
    const e = src.boardExplain[i];
    const m = src.board.rows[i]!.measure;
    if (e === undefined) return e;
    if (RUN_ROWS.has(m)) return plusCommission(e, sum);
    return m === TOP && !sameTop(i) ? undefined : e;
  };
  const view: MoreSource = { ...src,
    brief: { ...src.brief, items: src.brief.items.map((x) =>
      x.id === "net" && x.amount !== null
        ? { ...x, amount: fils(x.amount + sum) } : x) },
    briefExplain: { ...src.briefExplain, ...(src.briefExplain["net"] ===
      undefined ? {} : { net: plusCommission(src.briefExplain["net"],
      sum) }) },
    board: { ...src.board, ytdGross: fils(src.board.ytdGross + sum), rows },
    boardExplain: src.board.rows.map((_, i) => explainOf(i)),
    boardTotal: plusCommission(src.boardTotal, sum) };
  byAdded.set(added, view);
  return view;
}
