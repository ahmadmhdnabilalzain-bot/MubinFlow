import { useId, type ReactNode } from "react";
import { Avatar, Card, SectionHeader, StatTile } from "../ui/kit";
import { Money } from "../ui/Money";
import { RowLink } from "../ui/RowLink";
import { PageHead } from "../ui/templates";
import type { FactValue } from "./detail";
import s from "./clients.module.css";

/** One row of a short list: opens its page; `end` sits at the end. */
export interface ListItem {
  key: string;
  href: string;
  title: ReactNode;
  sub?: ReactNode;
  end?: ReactNode;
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
            {x.end === undefined ? <span /> : <span>{x.end}</span>}
          </RowLink>
        </li>))}
    </ul>
  );
}

/** A fact's value: words, an amount through Money (Hide amounts), or a
 * node the page draws itself (see `Breakable`). */
export type Cell = FactValue | { node: ReactNode };

export function Value(p: { v: Cell }) {
  if (typeof p.v === "string") return <>{p.v}</>;
  if ("node" in p.v) return <>{p.v.node}</>;
  return <Money value={p.v.fils} size="sm" />;
}

/** Text that may wrap after each "@" and "." (a break point, drawn with
 * no visible character), so an e-mail address never splits mid-word. */
export function Breakable(p: { text: string }) {
  const parts = p.text.split(/(?<=[@.])/);
  return (
    <>{parts.map((x, i) => (
      <span key={i}>{x}{i < parts.length - 1 ? <wbr /> : null}</span>))}</>
  );
}

/** Label and value pairs. */
export function Facts(p: { rows: readonly [string, Cell][] }) {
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

/** A page: the shared head, then the content in one column. */
export function Page(p: { title: string; children: ReactNode;
  actions?: ReactNode }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} actions={p.actions} />
      {p.children}
    </div>
  );
}

/** A titled block on a kit card. `informational` when it holds no
 * control (the dead-click check then expects none). */
export function Panel(p: { title: string; children: ReactNode;
  count?: ReactNode; sub?: ReactNode; informational?: boolean }) {
  const id = useId();
  return (
    <Card as="section" labelledBy={id} pad="md"
      informational={p.informational === true}>
      <SectionHeader level={3} id={id} title={p.title}
        {...(p.count === undefined ? {} : { count: p.count })}
        {...(p.sub === undefined ? {} : { sub: p.sub })} />
      {p.children}
    </Card>
  );
}

/** Headline figures, read only. Pass <Money/> for money. */
export function Figures(p: { items: { key: string; label: ReactNode;
  value: ReactNode; why?: string }[] }) {
  return (
    <div className={s.figures}>
      {p.items.map((t) => (
        <StatTile key={t.key} flat label={t.label} value={t.value}
          {...(t.why === undefined ? {} : { sub: t.why })} />))}
    </div>
  );
}

/** A person or company as a kit avatar (decorative). */
export function Face(p: { id: string; name: string }) {
  return <Avatar id={p.id} name={p.name} size={32} />;
}
