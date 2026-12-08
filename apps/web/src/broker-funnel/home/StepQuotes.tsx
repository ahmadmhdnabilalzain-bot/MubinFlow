import { fils } from "@payroll/engine";
import { useState } from "react";
import { formatMoney } from "../../i18n/format";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { differences, type Offer } from "./offers";
import type { HomeInput } from "./source";
import { say } from "./words";
import s from "../health/health.module.css";

const pct = (bp: number): string => bp === 10000 ? "no change"
  : `${bp > 10000 ? "+" : "-"}${Math.abs(bp - 10000) / 100}%`;

/** "Why this price": every cover, then the factors and the VAT. */
function Why(p: { offer: Offer; onClose: () => void }) {
  const q = p.offer.quote;
  const factors = [
    say("why.f.emirate", { pct: pct(q.emirateBp) }),
    say("why.f.age", { pct: pct(q.ageBp) }),
    say("why.f.villa", { pct: pct(q.villaBp) }),
    say("why.f.security", { pct: pct(q.securityBp) })];
  return (
    <section className={s["panel"]} aria-label={say("why.title")}
      data-why={p.offer.insurer.id}>
      <h3 className={s["h3"]}>{say("why.title")}: {p.offer.name}</h3>
      <p className={s["hint"]}>{say("why.intro")}</p>
      <div className={s["scroll"]}>
        <table className={s["table"]}>
          <thead><tr>
            <th scope="col">{say("why.cover")}</th>
            <th scope="col">{say("why.sum")}</th>
            <th scope="col">{say("why.rate")}</th>
            <th scope="col">{say("why.base")}</th>
            <th scope="col">{say("why.net")}</th></tr></thead>
          <tbody>
            {q.lines.map((l) => (
              <tr key={l.id}>
                <th scope="row">{l.label}</th>
                <td>{l.sumFils > 0 ? <Money value={fils(BigInt(l.sumFils))}
                  size="sm" /> : "-"}</td>
                <td>{l.rateBp > 0 ? `${l.rateBp / 100}%` : "flat"}</td>
                <td><Money value={fils(BigInt(l.baseFils))} size="sm" />
                </td>
                <td><Money value={fils(BigInt(l.premiumFils))} size="sm" />
                </td>
              </tr>))}
          </tbody>
          <tfoot>
            <tr><th scope="row" colSpan={4}>{say("why.total.net")}</th>
              <td><Money value={fils(BigInt(q.netFils))} size="sm" /></td>
            </tr>
            <tr><th scope="row" colSpan={4}>{say("why.total.vat")}</th>
              <td><Money value={fils(BigInt(q.vatFils))} size="sm" /></td>
            </tr>
            <tr><th scope="row" colSpan={4}>{say("why.total")}</th>
              <td><Money value={fils(BigInt(q.totalFils))} size="sm" />
              </td></tr>
          </tfoot>
        </table>
      </div>
      <p className={s["hint"]}>{say("why.factors")}: {factors.join("; ")}.
      </p>
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={p.onClose}>{say("why.close")}</button>
      </div>
    </section>);
}

/** Step five: the insurers side by side, with real differences. */
export function StepQuotes(p: { input: HomeInput; offers: Offer[];
  onBack: () => void; onChoose: (insurerId: string) => void }) {
  const [why, setWhy] = useState<string | null>(null);
  const open = p.offers.find((o) => o.insurer.id === why);
  return (
    <section className={s["form"]}>
      <h2 className={s["h2"]}>{say("quotes.title")}</h2>
      <p className={s["hint"]}>{say("quotes.lede")}</p>
      <p className={s["hint"]}>{say("quotes.summary", { dwelling:
        p.input.dwelling === "villa" ? "Villa" : "Apartment",
      emirate: ({ dubai: "Dubai", "abu-dhabi": "Abu Dhabi", sharjah:
        "Sharjah" } as const)[p.input.emirate], area: p.input.areaSqm })}
      </p>
      <ul className={s["cards"]}>
        {p.offers.map((o) => (
          <li className={s["card"]} key={o.insurer.id}
            data-offer={o.insurer.id}>
            <div>
              <h3 className={s["h3"]}>{o.name}</h3>
              {o.badges.length > 0 && (
                <p className={s["hint"]}>{o.badges.map((x) =>
                  say(`quotes.badge.${x}`)).join(", ")}</p>)}
              <p className={s["insurer"]}>{o.insurer.notes.join(". ")}.</p>
            </div>
            <div className={s["price"]}>
              <span className={s["hint"]}>{say("quotes.yearly")}</span>
              <Money value={fils(BigInt(o.quote.totalFils))} size="lg" />
              <span className={s["hint"]}>{say("quotes.excl", { net:
                formatMoney(fils(BigInt(o.quote.netFils)), "en") })}</span>
            </div>
            <dl className={s["facts"]}>
              {differences(o, p.input).map((d) => (
                <div key={d.key}><dt>{d.label}</dt><dd>{d.value}</dd>
                </div>))}
            </dl>
            <div className={s["row"]}>
              <button type="button"
                className={`${b["btn"]} ${b["secondary"]}`}
                onClick={() => setWhy(why === o.insurer.id ? null
                  : o.insurer.id)}>{say("quotes.why")}</button>
              <button type="button"
                className={`${b["btn"]} ${b["primary"]}`}
                onClick={() => p.onChoose(o.insurer.id)}>
                {say("quotes.choose")}</button>
            </div>
          </li>))}
      </ul>
      {open !== undefined && (
        <Why offer={open} onClose={() => setWhy(null)} />)}
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={p.onBack}>{say("quotes.edit")}</button>
      </div>
    </section>);
}
