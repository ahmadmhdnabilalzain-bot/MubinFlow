import { useState, type FormEvent } from "react";
import { formatAed, type Fils } from "@payroll/engine";
import b from "../ui/button.module.css";
import { Field, Tick } from "./Fields";
import type { Card } from "./price";
import type { Journey } from "./types";
import { useSay } from "./words";
import s from "./funnel.module.css";

const aed = (n: number | bigint): string => formatAed(BigInt(n) as Fils);

/** The papers the visitor added, by name. */
export function docsOf(j: Journey): string[] {
  const f = j.car.files;
  return [
    ...(f.cardFront === true && f.cardBack === true
      ? ["Registration card, front and back"] : []),
    ...(f.test === true ? ["Test certificate"] : []),
    ...(f.dealer === true ? ["Dealer's quotation"] : []),
    ...(f.noClaims === true ? ["No-claims letter"] : [])];
}

/** Step four: the summary, the papers received, plain demo terms, and
 * the two ways to pay (a sample card, or a payment link). */
export function StepPay(p: { j: Journey; card: Card; onPay(): void;
  onLink(): void; onOpenLink(): void; onBack(): void }) {
  const say = useSay();
  const { j, card } = p;
  const r = card.rated;
  const [agree, setAgree] = useState(false);
  const [mode, setMode] = useState<"card" | null>(null);
  const [tried, setTried] = useState(false);
  const extras = r.addOns.filter((a) => a.status === "optional" &&
    a.selected).map((a) => say(`addon.${a.code}` as never));
  const docs = docsOf(j);
  const gate = (go: () => void): void => {
    setTried(true);
    if (agree) go();
  };
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    gate(p.onPay);
  };
  if (j.status === "saved") {
    return (
      <section className={s["form"]}>
        <h1 className={s["title"]}>{say("saved.title")}</h1>
        <p className={s["lede"]}>{say("pay.linkText")}</p>
        <div className={s["panel"]}>
          <strong>{say("pay.linkMade")}</strong>
          <span className={s["big"]} data-testid="pay-link">
            {j.linkUrl}</span>
          <p className={s["demo"]}>{say("demo.link")}</p>
          <div className={s["actions"]}>
            <button type="button" className={`${b["btn"]} ${b["primary"]}`}
              onClick={p.onOpenLink}>{say("pay.linkPay")}</button>
          </div>
          <p className={s["demo"]}>{say("demo.pay")}</p>
        </div>
      </section>);
  }
  return (
    <form className={s["form"]} onSubmit={submit} noValidate>
      <h1 className={s["title"]}>{say("pay.title")}</h1>
      <section className={s["panel"]}>
        <h2>{say("pay.summary")}</h2>
        <dl className={s["sum"]}>
          <dt>{say("pay.you")}</dt><dd>{j.about.name}</dd>
          <dt>{say("pay.car")}</dt>
          <dd>{`${j.car.year} ${j.car.make} ${j.car.model}`}</dd>
          <dt>{say("pay.insurer")}</dt><dd>{card.insurerName}</dd>
          <dt>{say("pay.cover")}</dt>
          <dd>{say(`tab.${card.cover}`)}</dd>
          {extras.length > 0 && (<><dt>{say("pay.extras")}</dt>
            <dd>{extras.join(", ")}</dd></>)}
          <dt>{say("pay.premium")}</dt><dd>{aed(r.subtotal)}</dd>
          <dt>{say("pay.vat")}</dt><dd>{aed(r.vat)}</dd>
          <dt className={s["total"]}>{say("pay.total")}</dt>
          <dd className={s["total"]}>{aed(r.total)}</dd>
        </dl>
      </section>
      <section className={s["panel"]}>
        <h2>{say("pay.docs")}</h2>
        {docs.length === 0 ? <p>{say("pay.docsNone")}</p> : (
          <ul className={s["facts"]}>
            {docs.map((d) => (
              <li key={d}>{d} <span className={s["help"]}>
                ({say("up.sample")})</span></li>))}
          </ul>)}
      </section>
      <section className={s["panel"]}>
        <h2>{say("pay.terms")}</h2>
        <ul className={s["facts"]}>
          <li>{say("pay.terms1")}</li>
          <li>{say("pay.terms2")}</li>
          <li>{say("pay.terms3")}</li>
        </ul>
        <Tick name="agree" label={say("pay.agree")} checked={agree}
          onChange={setAgree} />
        {tried && !agree && (
          <p role="alert" className={s["error"]}>{say("pay.agreeFirst")}</p>)}
      </section>
      {mode === "card" && (
        <section className={s["panel"]}>
          <h2>{say("pay.card")}</h2>
          <Field label={say("pay.cardName")} name="cardName"
            value="DEMO CARDHOLDER" onChange={() => undefined} />
          <Field label={say("pay.cardNo")} name="cardNo"
            value="0000 0000 0000 0000" inputMode="numeric"
            onChange={() => undefined} />
          <div className={s["row2"]}>
            <Field label={say("pay.cardExp")} name="cardExp" value="12/30"
              onChange={() => undefined} />
            <Field label={say("pay.cardCvv")} name="cardCvv" value="000"
              inputMode="numeric" onChange={() => undefined} />
          </div>
          <p className={s["demo"]}>{say("demo.card")}</p>
          <div className={s["actions"]}>
            <button type="submit" className={`${b["btn"]} ${b["primary"]}`}>
              {say("pay.go", { amount: aed(r.total) })}</button>
          </div>
        </section>)}
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={p.onBack}>{say("back")}</button>
        {mode !== "card" && (
          <button type="button" className={`${b["btn"]} ${b["primary"]}`}
            onClick={() => setMode("card")}>{say("pay.card")}</button>)}
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={() => gate(p.onLink)}>{say("pay.link")}</button>
      </div>
      <p className={s["demo"]}>{say("demo.pay")}</p>
    </form>);
}
