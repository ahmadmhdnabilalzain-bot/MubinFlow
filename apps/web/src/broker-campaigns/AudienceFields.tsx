import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { ownerLabel } from "./people";
import type { Audience } from "./audience";
import { KINDS, type AudienceFilter, type Holding, type Person,
  type PersonKind, type Who } from "./model";
import { jobOf } from "./staff-job";
import s from "./campaigns.module.css";
import { EN, HOLDING_WORD, WHO_WORD } from "./words";

const KIND_WORD: Record<PersonKind, string> = {
  lead: EN.kindLead, contact: EN.kindContact, client: EN.kindClient };

const monthName = (m: string): string => {
  const names = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
  return `${names[Number(m.slice(5, 7)) - 1] ?? m} ${m.slice(0, 4)}`;
};

/** The audience filters and the count line with the consent note. */
export function AudienceFields(p: { filter: AudienceFilter;
  onChange(f: AudienceFilter): void; people: readonly Person[];
  aud: Audience }) {
  const f = p.filter;
  const { data } = useDemo();
  const { lang } = useLocale();
  const who = (o: string): string => {
    try {
      return ownerLabel(o, data.employee(o).name[lang],
        jobOf(o));
    } catch { return ownerLabel(o, undefined, undefined); }
  };
  const set = (patch: Partial<AudienceFilter>): void =>
    p.onChange({ ...f, ...patch });
  const opts = useMemo(() => ({
    months: [...new Set(p.people.map((x) => x.renewalMonth)
      .filter((x) => x !== ""))].sort(),
    emirates: [...new Set(p.people.map((x) => x.emirate)
      .filter((x) => x !== ""))].sort(),
    owners: [...new Set(p.people.map((x) => x.owner))].sort(),
  }), [p.people]);
  const toggle = (k: PersonKind): void => set({ kinds: f.kinds.includes(k)
    ? f.kinds.filter((x) => x !== k) : [...f.kinds, k] });
  return (
    <section className={s.panel} aria-labelledby="cmp-aud">
      <h2 id="cmp-aud" className={s.h2}>{EN.audience}</h2>
      <fieldset className={s.kinds}>
        <legend className={s.note}>{EN.fKinds}</legend>
        {KINDS.map((k) => (
          <label key={k} className={s.check}>
            <input type="checkbox" checked={f.kinds.includes(k)}
              onChange={() => toggle(k)} /> {KIND_WORD[k]}</label>))}
      </fieldset>
      <div className={s.row}>
        <label className={s.field}>{EN.fHolding}
          <select className={s.control} value={f.holding}
            onChange={(e) => set({ holding: e.target.value as Holding })}>
            {(Object.keys(HOLDING_WORD) as Holding[]).map((h) => (
              <option key={h} value={h}>{HOLDING_WORD[h]}</option>))}
          </select></label>
        <label className={s.field}>{EN.fWho}
          <select className={s.control} value={f.who}
            onChange={(e) => set({ who: e.target.value as Who })}>
            {(Object.keys(WHO_WORD) as Who[]).map((w) => (
              <option key={w} value={w}>{WHO_WORD[w]}</option>))}
          </select></label>
        <label className={s.field}>{EN.fRenewal}
          <select className={s.control} value={f.renewalMonth}
            onChange={(e) => set({ renewalMonth: e.target.value })}>
            <option value="">{EN.anyOption}</option>
            {opts.months.map((m) => (
              <option key={m} value={m}>{monthName(m)}</option>))}
          </select></label>
        <label className={s.field}>{EN.fEmirate}
          <select className={s.control} value={f.emirate}
            onChange={(e) => set({ emirate: e.target.value })}>
            <option value="">{EN.anyOption}</option>
            {opts.emirates.map((m) => (
              <option key={m} value={m}>{m}</option>))}
          </select></label>
        <label className={s.field}>{EN.fOwner}
          <select className={s.control} value={f.owner}
            onChange={(e) => set({ owner: e.target.value })}>
            <option value="">{EN.anyOption}</option>
            {opts.owners.map((o) => (
              <option key={o} value={o}>{who(o)}</option>))}
          </select></label>
      </div>
      <p className={s.sub} data-testid="cmp-counts">
        <strong>{p.aud.matching.length}</strong> {EN.matching}.{" "}
        <strong>{p.aud.send.length}</strong> {EN.willSend}.{" "}
        <strong>{p.aud.withdrawn.length}</strong> {EN.leftOut}.</p>
      <p className={s.note}>{EN.leftOutWhy}</p>
      {p.aud.matching.length === 0 && <p className={s.note}>{EN.noOne}</p>}
    </section>
  );
}
