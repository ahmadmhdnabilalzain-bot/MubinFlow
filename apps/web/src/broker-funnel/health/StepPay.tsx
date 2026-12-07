import { useState } from "react";
import { formatMoney } from "../../i18n/format";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { needsReview } from "./declaration";
import { planTitle, insurerLine } from "./facts";
import type { Answers, Applicant, PayMethod } from "./model";
import { MemberLines } from "./MemberLines";
import type { Offer } from "./plans";
import { say } from "./words";
import s from "./health.module.css";

/** Step d: review the plan and pay. Simulated: nothing is charged. */
export function StepPay(p: { offer: Offer; applicant: Applicant;
  answers: Answers; onPay: (m: PayMethod) => void; onBack: () => void }) {
  const [method, setMethod] = useState<PayMethod>("card");
  const [busy, setBusy] = useState(false);
  const review = needsReview(p.answers);
  const total = formatMoney(p.offer.price.total, "en");
  return (
    <form className={s["form"]} onSubmit={(e) => {
      e.preventDefault();
      setBusy(true);
      p.onPay(method);
    }}>
      <h2 className={s["h2"]}>{say("pay.title")}</h2>
      <section className={s["panel"]}>
        <h3 className={s["h3"]}>{say("pay.plan")}</h3>
        <p>{planTitle(p.offer)}<br />
          <span className={s["hint"]}>{insurerLine(p.offer)}</span></p>
        <p className={s["hint"]}>{say("pay.members")}: {p.offer.price
          .members.map((m) => m.name).join(", ")}</p>
        <MemberLines lines={p.offer.price.members.map((m) =>
          ({ key: m.personId, name: m.name, fils: m.premium }))} />
        <dl className={s["sum"]}>
          <div><dt>{say("pay.net")}</dt>
            <dd><Money value={p.offer.price.net} size="md" /></dd></div>
          <div><dt>{say("pay.vat")}</dt>
            <dd><Money value={p.offer.price.vat} size="md" /></dd></div>
          <div><dt>{say("pay.total")}</dt>
            <dd><Money value={p.offer.price.total} size="lg" /></dd></div>
        </dl>
        <p className={s["hint"]} role="status">
          {say(review ? "pay.review.yes" : "pay.review.no")}</p>
      </section>
      <fieldset className={s["group"]}>
        <legend>{say("pay.method")}</legend>
        <div className={s["row"]}>
          {(["card", "link"] as const).map((m) => (
            <label className={s["radio"]} key={m}>
              <input type="radio" name="method" value={m}
                checked={method === m} onChange={() => setMethod(m)} />
              {say(m === "card" ? "pay.card" : "pay.link")}
            </label>))}
        </div>
        {method === "card" ? (<>
          <p className={s["hint"]}>{say("pay.cardHelp")}</p>
          <div className={s["grid"]}>
            <label className={s["field"]}>{say("pay.cardNo")}
              <input inputMode="numeric" defaultValue="0000 0000 0000 0000"
                autoComplete="off" /></label>
            <label className={s["field"]}>{say("pay.cardExp")}
              <input defaultValue="12/30" autoComplete="off" /></label>
            <label className={s["field"]}>{say("pay.cardCvv")}
              <input inputMode="numeric" defaultValue="000"
                autoComplete="off" /></label>
          </div></>) : (
          <p className={s["hint"]}>{say("pay.linkHelp",
            { email: p.applicant.contact.email })}</p>)}
      </fieldset>
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          disabled={busy} onClick={p.onBack}>{say("back")}</button>
        <button type="submit" className={`${b["btn"]} ${b["primary"]}`}
          disabled={busy}>{busy ? say("pay.working")
            : say("pay.go", { amount: total })}</button>
      </div>
    </form>);
}
