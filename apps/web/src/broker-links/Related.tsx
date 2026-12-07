import { useId, type ReactNode } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import { Row } from "../ui/Row";
import type { Group, Item } from "./model";
import { useLinks } from "./useLinks";
import { GROUP_TITLE, RELATED, pick } from "./words";
import s from "./links.module.css";

function Line(p: { item: Item; href: string | null }) {
  const main = (
    <span className={s.main}>{p.item.title}<small>{p.item.sub}</small></span>);
  return (
    <li>
      {p.href === null
        ? <span className={s.item}>{main}</span>
        : <Row href={p.href} className={s.item}>{main}<span /></Row>}
    </li>
  );
}

function Panel(p: { group: Group }) {
  const { lang } = useLocale();
  const link = useLinks();
  const id = useId();
  const rows = p.group.items.map((i) => ({ i, href: link(i.ref) }));
  const title = pick(GROUP_TITLE[p.group.id], lang);
  return (
    <Card as="section" labelledBy={id} pad="md"
      informational={rows.every((r) => r.href === null)}>
      <SectionHeader level={3} id={id} title={title}
        count={rows.length} />
      <ul className={s.list} aria-label={title}>
        {rows.map((r) => <Line key={r.i.key} item={r.i} href={r.href} />)}
      </ul>
    </Card>
  );
}

/**
 * The records a page's record is tied to, one panel per kind, each row
 * a link to that record's page when this seat may open it (else plain
 * text, never a link the seat is refused).
 */
export function Related(p: { groups: readonly Group[];
  children?: ReactNode }) {
  const { lang } = useLocale();
  if (p.groups.length === 0) return null;
  return (
    <section className={s.stack} aria-label={pick(RELATED, lang)}>
      {p.groups.map((g) => <Panel key={g.id} group={g} />)}
      {p.children}
    </section>
  );
}
