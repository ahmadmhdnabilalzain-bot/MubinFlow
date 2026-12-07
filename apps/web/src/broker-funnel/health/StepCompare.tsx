import { useState } from "react";
import b from "../../ui/button.module.css";
import { CompareTable } from "./CompareTable";
import { PlanCard } from "./PlanCard";
import { WhyPrice } from "./WhyPrice";
import { EMIRATE_WORD } from "./pricing";
import {
  AREA_WORD, insurerName, MAX_COMPARE, NO_FILTER, TIER_WORD, visible,
  type Filter, type Offer, type SortKey,
} from "./plans";
import type { Applicant } from "./model";
import { INSURERS, type AreaOfCover, type PlanTier } from "./source";
import { say } from "./words";
import s from "./health.module.css";

const TIERS: readonly PlanTier[] =
  ["basic", "essential", "enhanced", "premier"];
const AREAS: readonly AreaOfCover[] =
  ["uae", "worldwide_ex_us", "worldwide"];
const SORTS: readonly SortKey[] = ["price-up", "price-down", "limit"];

/** Step b: one card per plan, filter and sort, compare up to three. */
export function StepCompare(p: { applicant: Applicant;
  all: readonly Offer[]; picked: readonly string[];
  onPick: (id: string) => void; onClear: () => void;
  onChoose: (id: string) => void; onBack: () => void }) {
  const [filter, setFilter] = useState<Filter>(NO_FILTER);
  const [why, setWhy] = useState<string | null>(null);
  const [table, setTable] = useState(false);
  const rows = visible(p.all, filter);
  const chosen = p.picked.flatMap((id) =>
    p.all.filter((o) => o.plan.id === id));
  const n = p.applicant.people.length;
  const tiers = TIERS.filter((t) => p.all.some((o) => o.plan.tier === t));
  const whyOffer = p.all.find((o) => o.plan.id === why);
  const comparing = table && chosen.length > 0;
  const set = (patch: Partial<Filter>): void =>
    setFilter({ ...filter, ...patch });
  return (
    <div>
      <h2 className={s["h2"]}>{say("compare.title")}</h2>
      <p className={s["lede"]}>{say("compare.summary", {
        people: n === 1 ? say("compare.people.one")
          : say("compare.people.many", { n }),
        emirate: EMIRATE_WORD[p.applicant.emirate] })}</p>
      {!comparing && <div className={s["filters"]}>
        <label className={s["field"]}>{say("filter.insurer")}
          <select value={filter.insurer}
            onChange={(e) => set({ insurer: e.target.value })}>
            <option value="all">{say("filter.all")}</option>
            {INSURERS.filter((i) => i.lines.includes("medical"))
              .map((i) => (<option key={i.id} value={i.id}>
                {insurerName(i.id)}</option>))}
          </select></label>
        <label className={s["field"]}>{say("filter.tier")}
          <select value={filter.tier} onChange={(e) =>
            set({ tier: e.target.value as Filter["tier"] })}>
            <option value="all">{say("filter.all")}</option>
            {tiers.map((t) => (<option key={t} value={t}>
              {TIER_WORD[t]}</option>))}
          </select></label>
        <label className={s["field"]}>{say("filter.area")}
          <select value={filter.area} onChange={(e) =>
            set({ area: e.target.value as Filter["area"] })}>
            <option value="all">{say("filter.all")}</option>
            {AREAS.map((a) => (<option key={a} value={a}>
              {AREA_WORD[a]}</option>))}
          </select></label>
        <label className={s["field"]}>{say("filter.sort")}
          <select value={filter.sort} onChange={(e) =>
            set({ sort: e.target.value as SortKey })}>
            {SORTS.map((k) => (<option key={k} value={k}>
              {say(`sort.${k}`)}</option>))}
          </select></label>
        <label className={s["check"]}>
          <input type="checkbox" checked={filter.maternity}
            onChange={(e) => set({ maternity: e.target.checked })} />
          {say("filter.maternity")}</label>
      </div>}
      {!comparing && <p className={s["hint"]} role="status">
        {say("plans.count", { n: rows.length })}</p>}
      {whyOffer !== undefined && (
        <WhyPrice offer={whyOffer} onClose={() => setWhy(null)} />)}
      {comparing && (
        <CompareTable offers={chosen} onClose={() => setTable(false)}
          onChoose={p.onChoose} />)}
      {comparing ? null : rows.length === 0 ? <p>{say("plans.none")}</p> : (
        <ul className={s["cards"]}>
          {rows.map((o) => (
            <PlanCard key={o.plan.id} offer={o}
              picked={p.picked.includes(o.plan.id)}
              full={p.picked.length >= MAX_COMPARE}
              onCompare={() => p.onPick(o.plan.id)}
              onWhy={() => setWhy(o.plan.id)}
              onChoose={() => p.onChoose(o.plan.id)} />))}
        </ul>)}
      {!comparing && <div className={s["bar"]}>
        <span>{chosen.length === 0 ? say("bar.none")
          : say("bar.compare", { n: chosen.length })}</span>
        <span className={s["row"]}>
          <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
            disabled={chosen.length === 0} onClick={p.onClear}>
            {say("bar.clear")}</button>
          <button type="button" className={`${b["btn"]} ${b["primary"]}`}
            disabled={chosen.length < 2}
            onClick={() => setTable(true)}>
            {say("bar.compare", { n: chosen.length })}</button>
        </span>
      </div>}
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={p.onBack}>{say("back")}</button>
      </div>
    </div>);
}
