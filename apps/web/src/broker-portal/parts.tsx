import type { ReactNode } from "react";
import type { Fils } from "@payroll/engine";
import { Money } from "../ui/Money";
import { Card } from "../ui/kit/Card";
import { StatusChip } from "../ui/kit/StatusChip";
import type { KitTone } from "../ui/kit/tone";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { CoverRow } from "./cover";
import cs from "../broker-client/client.module.css";
import s from "./portal.module.css";

/** Every portal page: the head, then the body in one column. */
export function PortalPage(p: { title: string; lede?: string | undefined;
  children: ReactNode }) {
  return (
    <>
      <h1 className={cs["title"]}>{p.title}</h1>
      {p.lede !== undefined && <p className={cs["lede"]}>{p.lede}</p>}
      <div className={s.stack}>{p.children}</div>
    </>
  );
}

/** Label and value rows; an amount goes through Money. */
export function Facts(p: { rows: readonly CoverRow[] }) {
  return (
    <dl className={s.facts}>
      {p.rows.map((r) => (
        <div key={r.label} className={s.fact}>
          <dt>{r.label}</dt>
          <dd>{r.money !== undefined ? <Money value={r.money} />
            : r.text}
            {r.note !== undefined && (
              <small className={s.sub}> {r.note}</small>)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Day(p: { iso: string }) {
  const { lang } = useLocale();
  return <>{formatDate(p.iso, lang)}</>;
}

export function Chip(p: { tone: KitTone; children: ReactNode }) {
  return <StatusChip tone={p.tone} size="sm">{p.children}</StatusChip>;
}

/** A card of information only (nothing in it is pressable). */
export function Info(p: { children: ReactNode; tone?: KitTone }) {
  return (
    <Card informational pad="md"
      {...(p.tone === undefined ? {} : { variant: "tinted" as const,
        tone: p.tone })}>
      <div className={s.item}>{p.children}</div>
    </Card>
  );
}

export const Amount = (p: { value: Fils }) => <Money value={p.value} />;

export function Empty(p: { children: ReactNode }) {
  return <p className={`${s.note} ${s.empty}`}>{p.children}</p>;
}

/** A row of choices; `value` is null while none is picked. */
export function Pick<T extends string>(p: { label: string; value: T | null;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void }) {
  return (
    <div className={s.pick} role="group" aria-label={p.label}>
      {p.options.map((o) => (
        <button key={o.value} type="button" className={s.pickBtn}
          aria-pressed={o.value === p.value}
          onClick={() => p.onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}
