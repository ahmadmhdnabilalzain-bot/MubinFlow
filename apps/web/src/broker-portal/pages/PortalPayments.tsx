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
import { METHOD_WORD, PAY_NOTE, whenWords } from "../words";
import s from "../portal.module.css";

type Way = "card" | "wallet" | "instalment";
const WAYS: readonly { value: Way; label: string }[] = [
  { value: "card", label: "Card" }, { value: "wallet", label: "Wallet" },
  { value: "instalment", label: "Instalments" }];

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
  const [paid, setPaid] = useState<ReadonlySet<string>>(new Set());
  const [open, setOpen] = useState("");
  const due = openInvoices(sc).filter((i) => !paid.has(i.id));
  const pay = (i: PortalInvoice, way: Way): void => {
    p.onAction?.({ type: "portal-pay", invoiceId: i.id,
      amountFils: i.dueFils, method: way });
    setPaid((x) => new Set(x).add(i.id));
    setOpen("");
  };
  return (
    <PortalPage title="Payments"
      lede="What is due, and what you have paid.">
      <section aria-labelledby="pt-due" className={s.stack}>
        <SectionHeader id="pt-due" title="Due" count={due.length} />
        {due.length === 0 && <Empty>
          {paid.size > 0 ? "Thank you. Your payment is recorded in this "
            + "demo." : "Nothing is due."}</Empty>}
        <ul className={s.list}>
          {due.map((i) => (
            <li key={i.id}>
              <Card container pad="md">
                <div className={s.item}>
                  <div className={s.itemHead}>
                    <span className={s.title}>{i.invoiceNo}</span>
                    {i.pastDue ? <Chip tone="critical">Past due</Chip>
                      : <Chip tone="attention">
                        Due {whenWords(i.daysToDue)}</Chip>}
                  </div>
                  <Money value={i.dueFils} size="lg" />
                  <span className={s.sub}>
                    {i.kind === "broker_fee" ? "Service fee"
                      : i.kind === "endorsement" ? "Policy change"
                        : "Premium"}
                    {i.policyNo ? `, policy ${i.policyNo}` : ""}. Due{" "}
                    <Day iso={i.dueOn} /></span>
                  {i.paidFils > 0n && (
                    <span className={s.sub}>Already paid{" "}
                      <Money value={i.paidFils} /></span>)}
                  {open === i.id ? (
                    <div className={s.stack}>
                      <p className={s.note}>{PAY_NOTE}</p>
                      {i.link && <p className={s.note}>Link: {i.link.url}
                        </p>}
                      <div className={s.pick}>
                        {WAYS.map((w) => (
                          <Button key={w.value} variant="secondary"
                            onClick={() => pay(i, w.value)}>
                            {w.label}</Button>))}
                      </div>
                    </div>
                  ) : (
                    <Button variant="primary" onClick={() => {
                      setOpen(i.id);
                      p.onAction?.({ type: "portal-pay-link-open",
                        invoiceId: i.id });
                    }}>Pay by link</Button>)}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </section>
      {sc.invoices.some((i) => i.instalments.length > 0) && (
        <section aria-labelledby="pt-inst" className={s.stack}>
          <SectionHeader id="pt-inst" title="Instalments" />
          {sc.invoices.filter((i) => i.instalments.length > 0).map((i) => (
            <Card key={i.id} informational pad="md">
              <div className={s.item}>
                <span className={s.title}>{i.invoiceNo}</span>
                <dl className={s.facts}>
                  {i.instalments.map((x) => (
                    <div key={x.n} className={s.fact}>
                      <dt>Instalment {x.n}, <Day iso={x.dueOn} /></dt>
                      <dd><Money value={x.amountFils} />{" "}
                        {x.paid ? <Chip tone="positive">Paid</Chip>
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
        <SectionHeader id="pt-hist" title="Paid"
          count={sc.payments.length} />
        {sc.payments.length === 0 && <Empty>No payments yet.</Empty>}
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
