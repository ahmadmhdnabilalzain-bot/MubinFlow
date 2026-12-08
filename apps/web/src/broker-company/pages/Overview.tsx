import { policiesOf } from "../../broker-property/view";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { Money } from "../../ui/Money";
import { Chip, Day, Empty } from "../../broker-portal/parts";
import {
  openInvoices, renewalsDue, isLive, type ClientScope,
} from "../../broker-portal/scope";
import { KIND_WORD } from "../../broker-portal/words";
import { useDemo } from "../../demo/state";
import type { ClientView } from "../../broker-client/scope";
import { useQuotes } from "../../broker-portal/mount";
import { useMedicalCount, useCompanyScope, useContact } from "../hooks";
import { openRequests } from "../view";
import { CompanyPage, Figure } from "./Page";
import { Quick } from "./Quick";
import s from "../company.module.css";
import { say } from "../words";

/**
 * The company overview: the policies (group medical and fleet motor)
 * with their renewal dates, invoices due, open requests, quotations
 * waiting and how many staff medical claims there are (a count only:
 * which employee claimed is private to them). No commission anywhere.
 */
export function Overview(p: { v: ClientView }) {
  const sc = useCompanyScope(p.v);
  const medical = useMedicalCount(p.v);
  const contact = useContact();
  const { state } = useDemo();
  const { quotes } = useQuotes(p.v);
  if (sc === null) return null;
  const live = sc.policies.filter(isLive);
  const due = openInvoices(sc);
  const renew = new Set(renewalsDue(sc).map((x) => x.id));
  const asks = openRequests(state, state.bkCoFleet, p.v.scope.clientId,
    state.brokerFleetEndorsements);
  const propertyN = policiesOf(state.bkProperty,
    p.v.scope.clientId).length;
  const waiting = quotes.filter((q) => q.state === "open");
  return (
    <CompanyPage title={`Welcome, ${contact?.name ?? sc.headName}`}
      lede={`${sc.headName}${contact === null ? "" : `, ${contact.job}`}`}>
      <dl className={s["figures"]}>
        <Figure label={say("ov.policies")} value={live.length} />
        <Figure label={say("ov.due")} value={due.length} />
        <Figure label={say("ov.requests")} value={asks.length} />
        <Figure label={say("claims.med")}
          value={medical} />
      </dl>
      <Quick />
      <section aria-labelledby="co-pol" className={s["stack"]}>
        <SectionHeader id="co-pol" title={say("ov.yours")} />
        {live.length === 0 && <Empty>{say("ov.none")}</Empty>}
        {live.map((x) => (
          <Card key={x.id} informational pad="md">
            <div className={s["item"]} data-testid="company-policy">
              <div className={s["itemHead"]}>
                <span className={s["name"]}>
                  {KIND_WORD[x.kind]}, {x.planName}</span>
                {renew.has(x.id)
                  ? <Chip tone="attention">{say("ov.renewal")}</Chip>
                  : <Chip tone="positive">{say("ov.inforce")}</Chip>}
              </div>
              <span>{x.insurerName}</span>
              <span className={s["sub"]}>{x.policyNo}. <Day iso={x.start} />
                {" to "}<Day iso={x.end} />
                {x.vehicles.length > 0
                  ? `. ${String(x.vehicles.length)} vehicles` : ""}</span>
              <span className={s["sub"]}>{say("fleet.cost")}{" "}
                <Money value={x.totalFils} /></span>
            </div>
          </Card>))}
      </section>
      {waiting.length > 0 && (
        <Card container pad="md">
          <p className={s["name"]}>
            {waiting.length === 1 ? say("ov.quote.one")
              : say("ov.quote.many", { n: waiting.length })}
          </p>
          <a className={s["link"]} href="#/client/quotes">
            {say("ov.quote.open")}</a>
        </Card>)}
      {propertyN > 0 && (
        <Card container pad="md">
          <p className={s["name"]} data-testid="company-property-line">
            {say("ov.property", { n: propertyN })}</p>
          <a className={s["link"]} href="#/client/property">
            {say("ov.property.open")}</a>
        </Card>)}
      <Requests asks={asks} />
      <Due sc={sc} />
      <p className={s["note"]}>{say("ov.demo")}</p>
    </CompanyPage>);
}

function Requests(p: { asks: ReturnType<typeof openRequests> }) {
  return (
    <section aria-labelledby="co-req" className={s["stack"]}>
      <SectionHeader id="co-req" title={say("ov.asks")} />
      {p.asks.length === 0
        ? <Empty>{say("ov.asks.none")}</Empty>
        : (
          <ul className={s["list"]} data-testid="company-requests">
            {p.asks.map((r) => (
              <li key={r.id} className={s["member"]}>
                <span className={s["item"]}>
                  <span className={s["name"]}>{r.what}</span>
                  <span className={s["sub"]}>{r.next}</span></span>
                <Chip tone="info">{r.stand}</Chip>
              </li>))}
          </ul>)}
    </section>);
}

function Due(p: { sc: ClientScope }) {
  const due = openInvoices(p.sc);
  if (due.length === 0) return null;
  return (
    <section aria-labelledby="co-due" className={s["stack"]}>
      <SectionHeader id="co-due" title={say("ov.due")} />
      <ul className={s["list"]}>
        {due.map((i) => (
          <li key={i.id} className={s["member"]}>
            <span className={s["item"]}>
              <span className={s["name"]}>{i.invoiceNo}</span>
              <span className={s["sub"]}>{say("ov.due.item")}{" "}
                <Day iso={i.dueOn} /></span>
            </span>
            <Money value={i.dueFils} size="sm" />
          </li>))}
      </ul>
      <a className={s["link"]} href="#/client/payments">
        {say("ov.pay")}</a>
    </section>);
}
