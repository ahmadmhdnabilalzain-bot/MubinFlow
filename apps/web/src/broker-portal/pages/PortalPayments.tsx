import { useState } from "react";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { Money } from "../../ui/Money";
import type { OnPortalAction } from "../actions";
import { Chip, Day, Empty, PortalPage } from "../parts";
import {
  openInvoices, type ClientScope, type PortalInvoice,
} from "../scope";
import {
  METHOD_WORD, PAY_NOTE, useWords, whenWords, type WordKey,
} from "../words";
import s from "../portal.module.css";

type Way = "card" | "wallet" | "instalment";
const WAYS: readonly { value: Way; label: WordKey }[] = [
  { value: "card", label: "pay.card" },
  { value: "wallet", label: "pay.wallet" },
  { value: "instalment", label: "pay.instalments" }];

/**
 * Payments: what is due, pay by link (simulated; "card, wallet or
 * instalments"), the instalment plan and what I have paid. Paying here
 * is a demo step: nothing real is charged. What I pay is the
 * insurer's premium and VAT, and the broker's own service fee where one
 * is invoiced to me; nothing of the broker's income is shown.
 */
export function PortalPayments(p: { scope: ClientScope;
  onAction?: OnPortalAction }) {
  const sc = p.scope;
  const say = useWords();
  const [paid, setPaid] = useState<ReadonlySet<string>>(new Set());
  const [open, setOpen] = useState("");
  const [thanks, setThanks] = useState(false);
  const due = openInvoices(sc).filter((i) => !paid.has(i.id));
  const pay = (i: PortalInvoice, way: Way): void => {
    p.onAction?.({ type: "portal-pay", invoiceId: i.id,
      amountFils: i.dueFils, method: way });
    // An instalment leaves the rest of the invoice due.
    if (way !== "instalment") {
      setPaid((x) => new Set(x).add(i.id));
    }
    setThanks(true);
    setOpen("");
  };
  return (
    <PortalPage title={say("pay.title")}
      lede={say("pay.lede")}>
      <section aria-labelledby="pt-due" className={s.stack}>
        <SectionHeader id="pt-due" title={say("pay.due")} count={due.length} />
        {thanks && due.length > 0 && (
          <p className={s.note} role="status">{say("pay.thanks")}</p>)}
        {due.length === 0 && <Empty>
          {thanks ? say("pay.thanks") : say("pay.nothing")}</Empty>}
        <ul className={s.list}>
          {due.map((i) => (
            <li key={i.id}>
              <Card container pad="md">
                <div className={s.item}>
                  <div className={s.itemHead}>
                    <span className={s.title}>{i.invoiceNo}</span>
                    {i.pastDue ? <Chip tone="critical">
                      {say("home.pastDue")}</Chip>
                      : <Chip tone="attention">
                        {say("home.dueWhen", {
                          when: whenWords(i.daysToDue, say) })}</Chip>}
                  </div>
                  <Money value={i.dueFils} size="lg" />
                  <span className={s.sub}>
                    {say(i.kind === "broker_fee" ? "pay.fee"
                      : i.kind === "endorsement" ? "pay.change"
                        : "pay.premium")}
                    {i.policyNo ? say("pay.policy", { no: i.policyNo })
                      : ""}{say("pay.dueDot")} <Day iso={i.dueOn} /></span>
                  {i.paidFils > 0n && (
                    <span className={s.sub}>{say("pay.already")}{" "}
                      <Money value={i.paidFils} /></span>)}
                  {open === i.id ? (
                    <div className={s.stack}>
                      <p className={s.note}>{PAY_NOTE}</p>
                      {i.link && <p className={s.note}>
                        {say("pay.link", { url: i.link.url })}</p>}
                      <div className={s.pick}>
                        {WAYS.map((w) => (
                          <Button key={w.value} variant="secondary"
                            onClick={() => pay(i, w.value)}>
                            {say(w.label)}</Button>))}
                      </div>
                    </div>
                  ) : (
                    <Button variant="primary" onClick={() => {
                      setOpen(i.id);
                      p.onAction?.({ type: "portal-pay-link-open",
                        invoiceId: i.id });
                    }}>{say("pay.byLink")}</Button>)}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </section>
      {sc.invoices.some((i) => i.instalments.length > 0) && (
        <section aria-labelledby="pt-inst" className={s.stack}>
          <SectionHeader id="pt-inst" title={say("pay.instalments.title")} />
          {sc.invoices.filter((i) => i.instalments.length > 0).map((i) => (
            <Card key={i.id} informational pad="md">
              <div className={s.item}>
                <span className={s.title}>{i.invoiceNo}</span>
                <dl className={s.facts}>
                  {i.instalments.map((x) => (
                    <div key={x.n} className={s.fact}>
                      <dt>{say("pay.instalment", { n: x.n })}{" "}
                        <Day iso={x.dueOn} /></dt>
                      <dd><Money value={x.amountFils} />{" "}
                        {x.paid ? <Chip tone="positive">{say("pay.paid")}</Chip>
                          : null}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </Card>
          ))}
        </section>
      )}
      <section aria-labelledby="pt-hist" className={s.stack}>
        <SectionHeader id="pt-hist" title={say("pay.history")}
          count={sc.payments.length} />
        {sc.payments.length === 0 && <Empty>{say("pay.noneYet")}</Empty>}
        <ul className={s.list}>
          {sc.payments.map((x) => (
            <li key={x.id}>
              <Card informational pad="md">
                <div className={s.itemHead}>
                  <span className={s.item}>
                    <span className={s.title}>{x.invoiceNo}</span>
                    <span className={s.sub}>{METHOD_WORD[x.method]},{" "}
                      <Day iso={x.at.slice(0, 10)} /></span>
                  </span>
                  <Money value={x.amountFils} />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </PortalPage>
  );
}
