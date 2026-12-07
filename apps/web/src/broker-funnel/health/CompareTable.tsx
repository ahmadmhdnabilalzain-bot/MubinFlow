import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { factRows, insurerLine, planTitle } from "./facts";
import type { Offer } from "./plans";
import { say } from "./words";
import s from "./health.module.css";

/** Up to three plans, side by side, one fact per row. */
export function CompareTable(p: { offers: readonly Offer[];
  onClose: () => void; onChoose: (id: string) => void }) {
  const rows = p.offers[0] === undefined ? [] : factRows(p.offers[0]);
  return (
    <section className={s["panel"]} aria-label={say("table.region")}
      data-compare="open">
      <h2 className={s["h2"]}>{say("table.title")}</h2>
      <p className={s["swipe"]} data-swipe-hint>{say("table.swipe")}</p>
      <div className={s["scroll"]} role="region" tabIndex={0}
        aria-label={say("table.title")}>
        <table className={s["table"]}>
          <thead><tr>
            <th scope="col">{say("table.fact")}</th>
            {p.offers.map((o) => (
              <th scope="col" key={o.plan.id}>{planTitle(o)}
                <br /><span className={s["hint"]}>{insurerLine(o)}</span>
              </th>))}</tr></thead>
          <tbody>
            <tr><th scope="row">{say("plan.yearly")}</th>
              {p.offers.map((o) => (
                <td key={o.plan.id}><Money value={o.price.total}
                  size="md" /></td>))}</tr>
            {rows.map((r, i) => (
              <tr key={r.key}><th scope="row">{r.label}</th>
                {p.offers.map((o) => (
                  <td key={o.plan.id}>{factRows(o)[i]?.value}</td>))}</tr>))}
            <tr><th scope="row" />
              {p.offers.map((o) => (
                <td key={o.plan.id}>
                  <button type="button"
                    className={`${b["btn"]} ${b["primary"]}`}
                    onClick={() => p.onChoose(o.plan.id)}>
                    {say("plan.choose")}</button></td>))}</tr>
          </tbody>
        </table>
      </div>
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={p.onClose}>{say("table.close")}</button>
      </div>
    </section>);
}
