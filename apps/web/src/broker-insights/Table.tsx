import type { ReactNode } from "react";
import { Card } from "../ui/kit";
import s from "./broker-insights.module.css";

export interface Col<R> {
  key: string;
  label: string;
  end?: boolean;
  render(r: R): ReactNode;
}

/**
 * The one table of the page: a labelled, scrollable table in a card,
 * with a footer row when `foot` is given. Rows carry `data-testid`
 * "bi-row" so a browser spec can count them.
 */
export function DataTable<R>(p: { label: string; cols: readonly Col<R>[];
  rows: readonly R[]; rowKey(r: R): string; foot?: readonly ReactNode[];
  empty?: string;
  /** The table's one "Why this figure" disclosure, under the rows. */
  why?: ReactNode }) {
  if (p.rows.length === 0 && p.empty !== undefined) {
    return <p className={s.quiet}>{p.empty}</p>;
  }
  return (
    <Card container pad="none">
      <div className={s.tableWrap}>
        <table className={s.table} aria-label={p.label}>
          <thead>
            <tr>
              {p.cols.map((c) => (
                <th key={c.key} scope="col"
                  className={c.end === true ? s.num : undefined}>
                  {c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {p.rows.map((r) => (
              <tr key={p.rowKey(r)} data-testid="bi-row">
                {p.cols.map((c) => (
                  <td key={c.key}
                    className={c.end === true ? s.num : undefined}>
                    {c.render(r)}</td>
                ))}
              </tr>
            ))}
          </tbody>
          {p.foot === undefined ? null : (
            <tfoot>
              <tr>
                {p.foot.map((cell, i) => (
                  <td key={p.cols[i]?.key ?? i}
                    className={p.cols[i]?.end === true ? s.num
                      : undefined}>{cell}</td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {p.why === undefined ? null : <div className={s.why}>{p.why}</div>}
    </Card>
  );
}
