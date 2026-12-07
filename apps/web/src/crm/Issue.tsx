import { fils } from "@payroll/engine";
import { useState } from "react";
import { INSURERS } from "../demo/data/adapter";
import { hrefOf } from "../demo/route";
import { DownloadPdf } from "../pdf";
import b from "../ui/button.module.css";
import { Card, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit";
import { Money } from "../ui/Money";
import { Figures, Page, Panel } from "./bits";
import { certificateDoc, invoiceDoc } from "./issue-docs";
import {
  acceptedQuote, insurerOfQuote, readyToPlace, stepOf, type Placement,
  type Step,
} from "./issue-logic";
import type { Crm } from "./useCrm";
import s from "./crm-issue.module.css";

const TONE: Record<Step, KitTone> = { placing: "info",
  "cover-confirmed": "attention", issued: "positive" };
const insurerName = (id: string): string =>
  INSURERS.find((i) => i.id === id)?.name ?? id;

/**
 * `#/crm/issue`: bind and issue (broker company only). An accepted
 * quotation is placed with an insurer, the policy number is issued, and
 * when the premium is paid the certificate and the invoice are made
 * (both SAMPLES). The seat rules are the CRM's.
 */
export function IssuePage(p: { crm: Crm }) {
  const { crm } = p;
  const { say } = crm;
  const placed = crm.state.crm.placements ?? [];
  const ready = readyToPlace(crm.w, placed);
  const n = (k: Step): number => placed.filter((x) => stepOf(x) === k)
    .length;
  return (
    <Page title={say("brk.title")}>
      <p className={s.demo}>{say("brk.demo")}</p>
      <Figures items={[
        { key: "ready", label: say("brk.f.ready"), value: ready.length },
        { key: "placed", label: say("brk.f.placed"),
          value: n("placing") },
        { key: "confirmed", label: say("brk.f.confirmed"),
          value: n("cover-confirmed") },
        { key: "issued", label: say("brk.f.issued"),
          value: placed.filter((x) => stepOf(x) === "issued" &&
            x.paidOn === null).length },
        { key: "paid", label: say("brk.f.paid"),
          value: placed.filter((x) => x.paidOn !== null).length }]} />
      <Panel title={say("brk.ready")}>
        {ready.length === 0
          ? <p className={s.muted}>{say("brk.ready.none")}</p>
          : <ul className={s.list}>{ready.map((r) => (
            <ReadyRow key={r.opp.id} crm={crm} oppId={r.opp.id} />))}</ul>}
      </Panel>
      <Panel title={say("brk.placements")}>
        {placed.length === 0
          ? <p className={s.muted}>{say("brk.placements.none")}</p>
          : <Card as="section" pad="none"
            ariaLabel={say("brk.placements")}>
            <ul className={s.list}>{placed.map((x) => (
              <PlacementRow key={x.id} crm={crm} x={x} />))}</ul></Card>}
      </Panel>
    </Page>
  );
}

function ReadyRow(p: { crm: Crm; oppId: string }) {
  const { crm } = p;
  const { say } = crm;
  const opp = crm.w.opps.find((o) => o.id === p.oppId)!;
  const q = acceptedQuote(crm.w, p.oppId)!;
  // Only insurers that write this line (motor or medical) are offered.
  const line = opp.offerType.startsWith("medical") ? "medical" : "motor";
  const writers = INSURERS.filter((i) => i.lines.includes(line));
  const named = insurerOfQuote(q, writers);
  const [insurer, setInsurer] = useState(named ?? writers[0]?.id ??
    INSURERS[0]!.id);
  const total = q.current.lines.reduce((a, l) => a + l.unit, 0);
  return (
    <li className={s.row}>
      <div className={s.head}>
        <a className={s.name} href={hrefOf("crm", "opportunities", opp.id)}>
          {opp.name}</a>
        <a href={hrefOf("crm", "quotes", q.id)}>{q.ref}</a>
      </div>
      <p className={s.facts}>
        <span>{say("brk.premium")} <Money value={fils(BigInt(total))} />
        </span>
        <span>{say("brk.vat", { pct: crm.tpl.quote.vatPercent })}</span>
      </p>
      <div className={s.acts}>
        <label className={s.pick}>{say("brk.with")}
          <select value={insurer}
            onChange={(e) => setInsurer(e.target.value)}>
            {writers.map((i) => <option key={i.id} value={i.id}>
              {i.name}</option>)}</select></label>
        {crm.canWork && <button type="button"
          className={`${b.btn} ${b.primary}`}
          onClick={() => crm.act({ type: "crm-broker-place",
            oppId: opp.id, insurerId: insurer, by: crm.me,
            on: crm.today })}>{say("brk.place")}</button>}
      </div>
    </li>
  );
}

function PlacementRow(p: { crm: Crm; x: Placement }) {
  const { crm, x } = p;
  const { say } = crm;
  const opp = crm.w.opps.find((o) => o.id === x.oppId);
  const q = crm.w.quotes.find((y) => y.id === x.quoteId);
  const step = stepOf(x);
  // The CRM lets a manager, or the owner of the opportunity, change it.
  const mayIssue = crm.canManage || (opp !== undefined &&
    opp.owner === crm.me);
  const insurer = insurerName(x.insurerId);
  const cover = crm.tpl.offerTypes.find((o) => o.id === opp?.offerType)
    ?.label.en ?? "";
  return (
    <li className={s.row}>
      <div className={s.head}>
        <a className={s.name} href={hrefOf("crm", "opportunities", x.oppId)}>
          {opp?.name ?? x.oppId}</a>
        <StatusChip tone={TONE[step]}>{say(`brk.step.${step}`)}
        </StatusChip>
        {step === "issued" && <StatusChip tone={x.paidOn === null
          ? "attention" : "positive"}>{say(x.paidOn === null
          ? "brk.unpaid" : "brk.paid")}</StatusChip>}
      </div>
      <p className={s.facts}><span>{insurer}</span>
        <span>{say("brk.placed.on", { day: crm.day(x.placedOn) })}</span>
        {x.policyNo !== null && <span>{say("brk.policy",
          { no: x.policyNo })}</span>}
        <span><Money value={fils(BigInt(x.totalFils))} /></span></p>
      <div className={s.acts}>
        {crm.canWork && step === "placing" && <button type="button"
          className={`${b.btn} ${b.primary}`}
          onClick={() => crm.act({ type: "crm-broker-confirm", id: x.id,
            by: crm.me, on: crm.today })}>{say("brk.confirm")}</button>}
        {crm.canWork && step === "cover-confirmed" && <button
          type="button" className={`${b.btn} ${b.primary}`}
          disabled={!mayIssue}
          aria-describedby={mayIssue ? undefined : `${x.id}-why`}
          onClick={() => crm.act({ type: "crm-broker-issue", id: x.id,
            insurer, by: crm.me, on: crm.today })}>
          {say("brk.issue")}</button>}
        {crm.canWork && step === "cover-confirmed" && !mayIssue && (
          <p id={`${x.id}-why`} className={s.muted} role="status">
            {say("brk.issueNotYours", { owner: crm.who(opp?.owner ??
              null) })}</p>)}
        {crm.canWork && step === "issued" && x.paidOn === null && <button
          type="button"
          className={`${b.btn} ${b.primary}`}
          onClick={() => crm.act({ type: "crm-broker-paid", id: x.id,
            by: crm.me, on: crm.today })}>{say("brk.pay")}</button>}
        {x.paidOn !== null && q !== undefined && <>
          <DownloadPdf label={say("brk.cert")} menu={false}
            doc={() => certificateDoc(x, crm.w, insurer, cover)} />
          <DownloadPdf label={say("brk.inv")} menu={false}
            doc={() => invoiceDoc(x, q, crm.w, crm.tpl.quote.vatPercent,
              insurer)} /></>}
      </div>
    </li>
  );
}
