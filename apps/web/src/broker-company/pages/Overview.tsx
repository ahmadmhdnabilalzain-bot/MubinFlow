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
import { useCompanyScope, useContact } from "../hooks";
import { openRequests } from "../view";
import { CompanyPage, Figure } from "./Page";
import s from "../company.module.css";

/**
 * The company overview: the policies (group medical and fleet motor)
 * with their renewal dates, invoices due, open requests, quotations
 * waiting and how many staff medical claims there are (a count only:
 * which employee claimed is private to them). No commission anywhere.
 */
export function Overview(p: { v: ClientView }) {
  const sc = useCompanyScope(p.v);
  const contact = useContact();
  const { state } = useDemo();
  const { quotes } = useQuotes(p.v);
  if (sc === null) return null;
  const live = sc.policies.filter(isLive);
  const due = openInvoices(sc);
  const renew = new Set(renewalsDue(sc).map((x) => x.id));
  const asks = openRequests(state, state.bkCoFleet, p.v.scope.clientId);
  const waiting = quotes.filter((q) => q.state === "open");
  return (
    <CompanyPage title={`Welcome, ${contact?.name ?? sc.headName}`}
      lede={`${sc.headName}${contact === null ? "" : `, ${contact.job}`}`}>
      <dl className={s["figures"]}>
        <Figure label="Policies in force" value={live.length} />
        <Figure label="Invoices due" value={due.length} />
        <Figure label="Open requests" value={asks.length} />
        <Figure label="Staff medical claims"
          value={p.v.medicalClaimCount} />
      </dl>
      <section aria-labelledby="co-pol" className={s["stack"]}>
        <SectionHeader id="co-pol" title="Your policies" />
        {live.length === 0 && <Empty>No policies in force.</Empty>}
        {live.map((x) => (
          <Card key={x.id} informational pad="md">
            <div className={s["item"]} data-testid="company-policy">
              <div className={s["itemHead"]}>
                <span className={s["name"]}>
                  {KIND_WORD[x.kind]}, {x.planName}</span>
                {renew.has(x.id)
                  ? <Chip tone="attention">Renewal due</Chip>
                  : <Chip tone="positive">In force</Chip>}
              </div>
              <span>{x.insurerName}</span>
              <span className={s["sub"]}>{x.policyNo}. <Day iso={x.start} />
                {" to "}<Day iso={x.end} />
                {x.vehicles.length > 0
                  ? `. ${String(x.vehicles.length)} vehicles` : ""}</span>
              <span className={s["sub"]}>Yearly cost{" "}
                <Money value={x.totalFils} /></span>
            </div>
          </Card>))}
      </section>
      {waiting.length > 0 && (
        <Card container pad="md">
          <p className={s["name"]}>
            {waiting.length === 1 ? "A quotation is waiting for you"
              : `${String(waiting.length)} quotations are waiting for you`}
          </p>
          <a className={s["link"]} href="#/client/quotes">
            Open the quotation</a>
        </Card>)}
      <Requests asks={asks} />
      <Due sc={sc} />
      <p className={s["note"]}>Demo: this is a sample client app with
        fictional data.</p>
    </CompanyPage>);
}

function Requests(p: { asks: ReturnType<typeof openRequests> }) {
  return (
    <section aria-labelledby="co-req" className={s["stack"]}>
      <SectionHeader id="co-req" title="Your open requests" />
      {p.asks.length === 0
        ? <Empty>No open requests. Ask for a joiner, a leaver or a
          vehicle change from Group medical or Fleet.</Empty>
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
      <SectionHeader id="co-due" title="Invoices due" />
      <ul className={s["list"]}>
        {due.map((i) => (
          <li key={i.id} className={s["member"]}>
            <span className={s["item"]}>
              <span className={s["name"]}>{i.invoiceNo}</span>
              <span className={s["sub"]}>Due <Day iso={i.dueOn} /></span>
            </span>
            <Money value={i.dueFils} size="sm" />
          </li>))}
      </ul>
      <a className={s["link"]} href="#/client/payments">
        Open payments</a>
    </section>);
}
