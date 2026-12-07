import { fils } from "@payroll/engine";
import { INSURERS } from "@payroll/demo-data/broker/reference";
import { Card, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit";
import b from "../ui/button.module.css";
import { Figures, Page, Panel } from "../crm/bits";
import { useCrm, type Crm } from "../crm/useCrm";
import { hrefOf } from "../demo/route";
import { DownloadPdf } from "../pdf";
import { Money } from "../ui/Money";
import type { ViewProps } from "../kernel/ui";
import { certificateDoc, invoiceDoc } from "./docs";
import {
  acceptedQuote, insurerOfQuote, readyToPlace, stepOf, type Placement,
  type Step,
} from "./logic";
import { useState } from "react";
import s from "./broker-pipeline.module.css";

const TONE: Record<Step, KitTone> = { placed: "info", issued: "attention",
  paid: "positive" };
const WORD: Record<Step, string> = { placed: "Placed with insurer",
  issued: "Policy issued, premium due", paid: "Premium paid" };
const insurerName = (id: string): string =>
  INSURERS.find((i) => i.id === id)?.name ?? id;

/**
 * `#/broker-pipeline`: bind and issue. An accepted quotation is placed
 * with an insurer, the policy number is issued, and when the premium is
 * paid the certificate and the invoice are made (both SAMPLES). The
 * seat rules are the CRM's: a seat the CRM refuses sees the wall.
 */
export function BrokerPipelineView(_p: ViewProps) {
  const crm = useCrm();
  if (!crm.allowed) {
    return <Page title="Bind and issue"><p className={s.muted}>This page
      is not available for your seat.</p></Page>;
  }
  const placed = crm.state.brokerPipeline.placements;
  const ready = readyToPlace(crm.w, placed);
  const n = (k: Step): number => placed.filter((x) => stepOf(x) === k)
    .length;
  return (
    <Page title="Bind and issue">
      <p className={s.demo}>Demo: a placement is recorded here and no
        insurer system is called. Certificates and invoices are samples.</p>
      <Figures items={[
        { key: "ready", label: "Accepted, ready to place",
          value: ready.length },
        { key: "placed", label: "Placed, to issue", value: n("placed") },
        { key: "issued", label: "Issued, premium due", value: n("issued") },
        { key: "paid", label: "Premium paid", value: n("paid") }]} />
      <Panel title="Ready to place">
        {ready.length === 0
          ? <p className={s.muted}>No accepted quotation is waiting to be
            placed. Mark a quotation accepted first.</p>
          : <ul className={s.list}>{ready.map((r) => (
            <ReadyRow key={r.opp.id} crm={crm} oppId={r.opp.id} />))}</ul>}
      </Panel>
      <Panel title="Placements">
        {placed.length === 0
          ? <p className={s.muted}>Nothing has been placed yet.</p>
          : <Card as="section" pad="none" ariaLabel="Placements">
            <ul className={s.list}>{placed.map((x) => (
              <PlacementRow key={x.id} crm={crm} x={x} />))}</ul></Card>}
      </Panel>
    </Page>
  );
}

function ReadyRow(p: { crm: Crm; oppId: string }) {
  const { crm } = p;
  const opp = crm.w.opps.find((o) => o.id === p.oppId)!;
  const q = acceptedQuote(crm.w, p.oppId)!;
  const [insurer, setInsurer] = useState(insurerOfQuote(q, INSURERS) ??
    INSURERS[0]!.id);
  const vat = crm.tpl.quote.vatPercent;
  const total = q.current.lines.reduce((a, l) => a + l.unit, 0);
  return (
    <li className={s.row}>
      <div className={s.head}>
        <a className={s.name} href={hrefOf("crm", "opportunities", opp.id)}>
          {opp.name}</a>
        <a href={hrefOf("crm", "quotes", q.id)}>{q.ref}</a>
      </div>
      <p className={s.facts}>
        <span>Premium and fee <Money value={fils(BigInt(total))} /></span>
        <span>VAT {vat}% on the quotation total</span></p>
      <div className={s.acts}>
        <label className={s.pick}>Placed with
          <select value={insurer}
            onChange={(e) => setInsurer(e.target.value)}>
            {INSURERS.map((i) => <option key={i.id} value={i.id}>
              {i.name}</option>)}</select></label>
        {crm.canWork && <button type="button"
          className={`${b.btn} ${b.primary}`}
          onClick={() => crm.dispatch({ type: "broker-pipeline-place",
            oppId: opp.id, insurerId: insurer, by: crm.me,
            on: crm.today })}>Place with insurer</button>}
      </div>
    </li>
  );
}

function PlacementRow(p: { crm: Crm; x: Placement }) {
  const { crm, x } = p;
  const opp = crm.w.opps.find((o) => o.id === x.oppId);
  const q = crm.w.quotes.find((y) => y.id === x.quoteId);
  const step = stepOf(x);
  const insurer = insurerName(x.insurerId);
  const act = (type: "broker-pipeline-issue" | "broker-pipeline-paid") =>
    crm.dispatch({ type, id: x.id, by: crm.me, on: crm.today });
  const cover = crm.tpl.offerTypes.find((o) => o.id === opp?.offerType)
    ?.label.en ?? "";
  return (
    <li className={s.row}>
      <div className={s.head}>
        <a className={s.name} href={hrefOf("crm", "opportunities", x.oppId)}>
          {opp?.name ?? x.oppId}</a>
        <StatusChip tone={TONE[step]}>{WORD[step]}</StatusChip>
      </div>
      <p className={s.facts}><span>{insurer}</span>
        <span>Placed {crm.day(x.placedOn)}</span>
        {x.policyNo !== null && <span>Policy {x.policyNo}</span>}
        <span><Money value={fils(BigInt(x.totalFils))} /></span></p>
      <div className={s.acts}>
        {crm.canWork && step === "placed" && <button type="button"
          className={`${b.btn} ${b.primary}`}
          onClick={() => act("broker-pipeline-issue")}>
          Issue policy number</button>}
        {crm.canWork && step === "issued" && <button type="button"
          className={`${b.btn} ${b.primary}`}
          onClick={() => act("broker-pipeline-paid")}>
          Record premium paid (demo)</button>}
        {step === "paid" && q !== undefined && <>
          <DownloadPdf label="Certificate (sample)" menu={false}
            doc={() => certificateDoc(x, crm.w, insurer, cover)} />
          <DownloadPdf label="Invoice (sample)" menu={false}
            doc={() => invoiceDoc(x, q, crm.w, crm.tpl.quote.vatPercent,
              insurer)} /></>}
      </div>
    </li>
  );
}
