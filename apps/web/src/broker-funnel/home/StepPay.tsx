import { fils } from "@payroll/engine";
import { useState } from "react";
import { formatMoney } from "../../i18n/format";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import type { PayMethod } from "./model";
import type { Offer } from "./offers";
import { homeDetails, type HomeInput } from "./source";
import { say } from "./words";
import s from "../health/health.module.css";

/** Step six: review the cover and the terms, then pay (Demo). */
export function StepPay(p: { offer: Offer; input: HomeInput;
  address: string; email: string; onPay: (m: PayMethod) => void;
  onBack: () => void }) {
  const [method, setMethod] = useState<PayMethod>("card");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const q = p.offer.quote;
  const d = homeDetails(p.input, p.offer.insurer, p.address);
  const total = formatMoney(fils(BigInt(q.totalFils)), "en");
  return (
    <form className={s["form"]} onSubmit={(e) => {
      e.preventDefault();
      if (!agreed) return;
      setBusy(true);
      p.onPay(method);
    }}>
      <h2 className={s["h2"]}>{say("pay.title")}</h2>
      <section className={s["panel"]}>
        <p><strong>{p.offer.name}</strong><br />
          <span className={s["hint"]}>{say("pay.home")}: {p.address}</span>
        </p>
        <h3 className={s["h3"]}>{say("pay.covers")}</h3>
        <ul className={s["facts"]}>
          {d.covers.map((c) => (
            <li key={c.id}>{c.label}: <Money value={fils(BigInt(c.sumFils))}
              size="sm" /></li>))}
        </ul>
        <h3 className={s["h3"]}>{say("pay.excess")}</h3>
        <ul className={s["facts"]}>
          {d.excess.map((x) => <li key={x}>{x}</li>)}
        </ul>
        <h3 className={s["h3"]}>{say("pay.terms")}</h3>
        <ul className={s["facts"]}>
          {d.terms.map((x) => <li key={x}>{x}</li>)}
        </ul>
        <dl className={s["sum"]}>
          <div><dt>{say("pay.net")}</dt><dd><Money
            value={fils(BigInt(q.netFils))} size="md" /></dd></div>
          <div><dt>{say("pay.vat")}</dt><dd><Money
            value={fils(BigInt(q.vatFils))} size="md" /></dd></div>
          <div><dt>{say("pay.total")}</dt><dd><Money
            value={fils(BigInt(q.totalFils))} size="lg" /></dd></div>
        </dl>
      </section>
      <label className={s["check"]}>
        <input type="checkbox" checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)} />
        {say("pay.agree")}</label>
      <fieldset className={s["group"]}>
        <legend>{say("pay.method")}</legend>
        <div className={s["row"]}>
          {(["card", "link"] as const).map((m) => (
            <label className={s["radio"]} key={m}>
              <input type="radio" name="method" value={m}
                checked={method === m} onChange={() => setMethod(m)} />
              {say(m === "card" ? "pay.card" : "pay.link")}</label>))}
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
            { email: p.email })}</p>)}
      </fieldset>
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          disabled={busy} onClick={p.onBack}>{say("back")}</button>
        <button type="submit" className={`${b["btn"]} ${b["primary"]}`}
          disabled={busy || !agreed}>{busy ? say("pay.working")
            : say("pay.go", { amount: total })}</button>
      </div>
    </form>);
}
