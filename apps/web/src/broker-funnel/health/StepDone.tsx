import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { fils } from "@payroll/engine";
import type { OnlineSale } from "./model";
import { MemberLines } from "./MemberLines";
import { insurerName } from "./plans";
import { say } from "./words";
import s from "./health.module.css";

const when = (iso: string): string => {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const names = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
  return `${d} ${names[m - 1]} ${y}`;
};

/** Step e: issued or with the insurer, the receipt, the member cards. */
export function StepDone(p: { sale: OnlineSale; policyNo: string | null;
  onSetUp: () => void }) {
  const x = p.sale;
  const issued = !x.review && p.policyNo !== null;
  return (
    <div data-done={issued ? "issued" : "review"}>
      <section className={s["banner"]} role="status">
        <h2>{say(issued ? "done.issued" : "done.review")}</h2>
        <p>{issued ? say("done.issuedText", { no: p.policyNo ?? "" })
          : say("done.reviewText")}</p>
      </section>
      <section className={s["panel"]}>
        <h3 className={s["h3"]}>{say("done.receipt")}</h3>
        <dl className={s["sum"]}>
          <div><dt>{say("done.receiptNo")}</dt><dd>{x.receiptNo}</dd></div>
        </dl>
        <MemberLines lines={x.members.map((m) => ({ key: m.id,
          name: m.name, fils: fils(BigInt(m.premiumFils)) }))} />
        <dl className={s["sum"]}>
          <div><dt>{say("pay.net")}</dt>
            <dd><Money value={fils(BigInt(x.netFils))} size="md" /></dd>
          </div>
          <div><dt>{say("pay.vat")}</dt>
            <dd><Money value={fils(BigInt(x.vatFils))} size="md" /></dd>
          </div>
          <div><dt>{say("done.total")}</dt>
            <dd><Money value={fils(BigInt(x.totalFils))} size="lg" /></dd>
          </div>
        </dl>
        <p className={s["hint"]}>{say("done.paid", { date: when(x.boughtOn),
          method: say(x.method === "card" ? "done.method.card"
            : "done.method.link") })}. {say("demo.panel")}</p>
      </section>
      <section className={s["panel"]}>
        <h3 className={s["h3"]}>{say("done.cards")}</h3>
        {!issued && <p className={s["hint"]}>{say("done.cardsReview")}</p>}
        {issued && (
          <ul className={s["ecards"]}>
            {x.members.map((m) => (
              <li className={s["ecard"]} key={m.id} data-ecard={m.id}>
                <span className={s["stamp"]}>{say("done.sample")}</span>
                <strong>{m.name}</strong>
                <small>{say("done.cardPlan", { plan: x.planName,
                  insurer: insurerName(x.insurerId) })}</small>
                <small>{p.policyNo}</small>
                <small>{when(x.start)} to {when(x.end)}</small>
              </li>))}
          </ul>)}
      </section>
      <section className={s["panel"]}>
        <h3 className={s["h3"]}>{say("done.setup")}</h3>
        <p>{say("done.setupHelp")}</p>
        <p className={s["hint"]}>{say("done.setupDemo")}</p>
        <div className={s["actions"]}>
          <button type="button" className={`${b["btn"]} ${b["primary"]}`}
            onClick={p.onSetUp}>{say("done.setup")}</button>
        </div>
      </section>
    </div>);
}
