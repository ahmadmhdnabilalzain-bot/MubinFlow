import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { factRows, insurerLine, perMemberText, planTitle } from "./facts";
import type { Offer } from "./plans";
import { say } from "./words";
import s from "./health.module.css";

/** One plan, for the whole family: price, facts and three actions. */
export function PlanCard(p: { offer: Offer; picked: boolean;
  full: boolean; onCompare: () => void; onWhy: () => void;
  onChoose: () => void }) {
  const o = p.offer;
  return (
    <li className={s["card"]} data-picked={p.picked}
      data-plan={o.plan.id}>
      <div>
        <h3 className={s["h3"]}>{planTitle(o)}</h3>
        <p className={s["insurer"]}>{insurerLine(o)}</p>
      </div>
      <div className={s["price"]}>
        <span className={s["hint"]}>{say("plan.yearly")}</span>
        <Money value={o.price.total} size="lg" />
        <span className={s["hint"]}>{perMemberText(o)}</span>
      </div>
      <dl className={s["facts"]}>
        {factRows(o).map((f) => (
          <div key={f.key}><dt>{f.label}</dt><dd>{f.value}</dd></div>))}
      </dl>
      <label className={s["check"]}>
        <input type="checkbox" checked={p.picked}
          disabled={p.full && !p.picked} onChange={p.onCompare} />
        {p.full && !p.picked ? say("plan.compareFull")
          : say("plan.compare")}
      </label>
      <div className={s["row"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={p.onWhy}>{say("plan.why")}</button>
        <button type="button" className={`${b["btn"]} ${b["primary"]}`}
          onClick={p.onChoose}>{say("plan.choose")}</button>
      </div>
    </li>);
}
