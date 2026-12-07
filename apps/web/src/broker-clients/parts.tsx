import type { ReactNode } from "react";
import { RowLink } from "../ui/RowLink";
import { Money } from "../ui/Money";
import type { FactValue } from "./detail";
import s from "./clients.module.css";

/** One row of a short list: opens its page; `right` sits at the end. */
export interface ListItem {
  key: string;
  href: string;
  title: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
}

/** A short list whose every row is a link (never a dead click). */
export function Items(p: { items: readonly ListItem[]; label: string }) {
  return (
    <ul className={s.list} aria-label={p.label}>
      {p.items.map((x) => (
        <li key={x.key}>
          <RowLink href={x.href} className={s.item}>
            <span className={s.itemMain}>{x.title}
              {x.sub === undefined ? null : <small>{x.sub}</small>}</span>
            {x.right === undefined ? <span /> : <span>{x.right}</span>}
          </RowLink>
        </li>))}
    </ul>
  );
}

/** A fact's value: words, or an amount through Money (Hide amounts). */
export function Value(p: { v: FactValue }) {
  return typeof p.v === "string" ? <>{p.v}</>
    : <Money value={p.v.fils} size="sm" />;
}

/** Label and value pairs. */
export function Facts(p: { rows: readonly [string, FactValue][] }) {
  return (
    <dl className={s.facts}>
      {p.rows.map(([k, v]) => (
        <div key={k} style={{ display: "contents" }}>
          <dt>{k}</dt><dd><Value v={v} /></dd>
        </div>))}
    </dl>
  );
}

/** A figure's own explanation (every figure says why). */
export function Why(p: { label: string; text: string }) {
  return (
    <details className={s.why}>
      <summary>{p.label}</summary>
      <p>{p.text}</p>
    </details>
  );
}
