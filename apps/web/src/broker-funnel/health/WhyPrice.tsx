import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { factorText } from "./pricing";
import type { Offer } from "./plans";
import { planTitle } from "./facts";
import { say } from "./words";
import s from "./health.module.css";

/** "Why this price": the sum, member by member, in plain steps. */
export function WhyPrice(p: { offer: Offer; onClose: () => void }) {
  const o = p.offer;
  return (
    <section className={s["panel"]} aria-label={say("why.title")}
      data-why={o.plan.id}>
      <h3 className={s["h3"]}>{say("why.title")}: {planTitle(o)}</h3>
      <p className={s["hint"]}>{say("why.intro")}</p>
      <div className={s["scroll"]}>
        <table className={s["table"]}>
          <thead><tr>
            <th scope="col">{say("why.member")}</th>
            <th scope="col">{say("why.band")}</th>
            <th scope="col">{say("why.base")}</th>
            <th scope="col">{say("why.loading")}</th>
            <th scope="col">{say("why.factor")}</th>
            <th scope="col">{say("why.net")}</th></tr></thead>
          <tbody>
            {o.price.members.map((m) => (
              <tr key={m.personId}>
                <th scope="row">{m.name}</th>
                <td>{m.band}</td>
                <td><Money value={m.base} size="sm" /></td>
                <td><Money value={m.loading} size="sm" /></td>
                <td>{factorText(m.factorBp)}</td>
                <td><Money value={m.premium} size="sm" /></td>
              </tr>))}
          </tbody>
          <tfoot>
            <tr><th scope="row" colSpan={5}>{say("why.total.net")}</th>
              <td><Money value={o.price.net} size="sm" /></td></tr>
            <tr><th scope="row" colSpan={5}>{say("why.total.vat")}</th>
              <td><Money value={o.price.vat} size="sm" /></td></tr>
            <tr><th scope="row" colSpan={5}>{say("why.total")}</th>
              <td><Money value={o.price.total} size="sm" /></td></tr>
          </tfoot>
        </table>
      </div>
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={p.onClose}>{say("why.close")}</button>
      </div>
    </section>);
}
