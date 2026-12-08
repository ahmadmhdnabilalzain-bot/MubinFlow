import { useEffect, useState } from "react";
import { fils } from "@payroll/engine";
import { useBooks } from "../broker-premiums/hooks";
import { Button } from "../ui/Button";
import { Money } from "../ui/Money";
import { StatusPill } from "../ui/templates";
import { Outside } from "../pay/parts";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { hrefOf } from "../demo/route";
import { expectedCommission, pctOfBp, commissionBpsOf } from "./commission";
import * as pq from "./quote";
import { overallRate, totalInsured } from "./rating";
import { stepOf } from "./policy";
import { aedToFils } from "./form";
import { surveyFor } from "./survey";
import { aedText, locationTotal, placeOf } from "./view";
import { useProperty } from "./useProperty";
import { ACTIVITY_NAME, BUILDING_NAME, COVER_NAME, LINE_NAME,
  QUOTE_STATUS, STEP_NAME, say, W } from "./words";
import { Field } from "./Parts";
import s from "./property.module.css";

const back = hrefOf("broker-property");

/** `#/broker-property/q/<id>`: one property quotation across several
 * Demo insurers (rate per mille, deductibles, sub-limits, exclusions),
 * the survey flag and note, the fee, sharing with the company, and,
 * once the company accepts, bind and issue. */
export function QuotePage(p: { id: string }) {
  const { lang } = useLocale();
  const x = useProperty();
  const stored = x.p.quotes[p.id];
  const [q, setQ] = useState<pq.PropertyQuote | null>(stored ?? null);
  const [fee, setFee] = useState("");
  const [say1, setSay] = useState("");
  const [problem, setProblem] = useState("");
  const books = useBooks();
  useEffect(() => {
    setQ(stored ?? null);
    setFee(stored === undefined || stored.brokerFee === 0n ? ""
      : String(Number(stored.brokerFee / 100n)));
  }, [stored]);
  const leadId = stored === undefined ? null : x.p.requests.find((r) =>
    r.id === stored.requestId)?.leadId ?? null;
  const clientId = stored === undefined ||
    stored.clientRef.startsWith("prospect:") ? null : stored.clientRef;
  if (q === null || stored === undefined || !x.inBook(clientId, leadId)) {
    return <Outside />;
  }
  const day = (iso: string): string => formatDate(iso, lang);
  const draft = q.status === "draft" && !x.readOnly;
  const attempt = (fn: () => void): void => {
    try {
      fn();
      setProblem("");
    } catch (e) {
      setProblem(e instanceof pq.PropertyQuoteError ? e.message
        : "That could not be done.");
    }
  };
  const put = (next: pq.PropertyQuote,
    step: "save" | "issue" | "share" | "revise"): void => {
    x.dispatch({ type: "bkp-quote-put", q: next, step, by: x.me,
      on: x.today });
    setSay(step === "save" ? W.saved : "");
  };
  const total = totalInsured(q.risk);
  const panel = pq.panelOf(q);
  const totals = pq.totalsOf(q);
  const placement = x.p.placements.find((y) => y.quoteId === q.id &&
    y.source === "quote");
  const policy = x.p.policies.find((y) => y.id === placement?.policyId);
  const invoice = placement === undefined ? undefined
    : books.invoices.find((v) => v.inv.id === `inv-iss-${placement.id}`);
  const chosen = q.options.find((o) => o.id === q.acceptance?.optionId);
  return (
    <div className={s["stack"]}>
      <a className={s["link"]} href={back}>{W.back}</a>
      <div className={s["cardHead"]}>
        <div>
          <h1 className={s["title"]}>{say("builder", { id: q.id })}
            {q.version > 1 ? ` (${say("newVersion", { n: q.version })})`
              : ""}</h1>
          <p className={s["lede"]}>{q.clientName}. {LINE_NAME[q.risk.line]}.
          </p></div>
        <StatusPill tone={q.status === "accepted" ? "ok"
          : q.status === "declined" ? "stop" : "neutral"}>
          {QUOTE_STATUS[q.status]}</StatusPill>
      </div>
      <section className={s["card"]} aria-labelledby="pq-risk">
        <h2 id="pq-risk" className={s["h2"]}>{W.riskTitle}</h2>
        <p className={s["sub"]}>{ACTIVITY_NAME[q.risk.activity]}:{" "}
          {q.risk.detail}. {W.totalInsured}{" "}
          <Money value={total} size="sm" />. Claims in three years:{" "}
          {q.risk.claims3y}.</p>
        <div className={s["tableWrap"]}>
          <table className={s["table"]}>
            <tbody>{q.risk.locations.map((l) => (
              <tr key={l.id}><td>{placeOf(l)}<br /><span
                className={s["sub"]}>{BUILDING_NAME[l.building]}.{" "}
                {say("protectionLine", { a: l.protection.sprinklers
                  ? W.sprinklersYes : W.sprinklersNo, b: l.protection
                  .alarms ? W.alarmsYes : W.alarmsNo,
                c: l.protection.civilDefence })}</span></td>
              <td className={s["num"]}>
                <Money value={fils(locationTotal(l))} size="sm" /></td>
              </tr>))}</tbody>
          </table>
        </div>
        <p className={s["sub"]}>{q.risk.covers.map((c) => COVER_NAME[c])
          .join(", ")}</p>
      </section>
      <section className={s["inner"]} aria-labelledby="pq-panel">
        <h2 id="pq-panel" className={s["h2"]}>{W.panel}</h2>
        <p className={s["sub"]}>{W.panelLede}</p>
        <div className={s["options"]} data-testid="panel">
          {panel.map((o) => {
            const on = q.options.find((y) => y.insurerId === o.insurerId);
            return (
              <div key={o.insurerId} className={s["card"]}
                data-testid="panel-option">
                <span className={s["name"]}>{o.insurerName}</span>
                {!o.eligible ? <p className={s["sub"]}>
                  {say("cannot", { why: o.reasons.join(" ") })}</p> : (<>
                  <p><Money value={o.netFils} size="md" />{" "}
                    <span className={s["sub"]}>{W.net}</span></p>
                  <p className={s["sub"]}>{say("overall", { n: (
                    overallRate(o.netFils, total) / 10000).toFixed(2) })}
                  </p>
                  <details>
                    <summary className={s["link"]}>{W.deductibles}
                    </summary>
                    <ul className={s["recs"]}>{o.deductibles.map((d) => (
                      <li key={d.label}>{d.label}: {d.text}</li>))}</ul>
                  </details>
                  <details>
                    <summary className={s["link"]}>{W.subLimits}
                    </summary>
                    <ul className={s["recs"]}>{o.subLimits.map((d) => (
                      <li key={d.label}>{d.label}: {d.text}</li>))}</ul>
                  </details>
                  <details>
                    <summary className={s["link"]}>{W.exclusions}
                    </summary>
                    <ul className={s["recs"]}>{o.exclusions.map((e) => (
                      <li key={e}>{e}</li>))}</ul>
                  </details>
                  <details>
                    <summary className={s["link"]}>{W.why}</summary>
                    <ul className={s["recs"]}>{o.lines.map((l) => (
                      <li key={l.code}>{COVER_NAME[l.code]}:{" "}
                        {say("perMille", { n: (l.rate / 10000)
                          .toFixed(2) })}, {aedText(l.premiumFils)}</li>))}
                      {o.why.map((w) => <li key={w}>{w}</li>)}</ul>
                  </details>
                  <Button variant="secondary" disabled={!draft ||
                    on !== undefined || q.options.length >= pq.MAX_OPTIONS}
                  onClick={() => attempt(() => setQ(pq.addOption(q, o)))}>
                    {on === undefined ? W.addOption : W.chosen}</Button>
                </>)}
              </div>);
          })}
        </div>
      </section>
      <section className={s["inner"]} aria-labelledby="pq-opt">
        <h2 id="pq-opt" className={s["h2"]}>{W.chosen}</h2>
        {q.options.length === 0 ? <p className={s["note"]}>
          {W.noOptions}</p> : (
          <div className={s["tableWrap"]}>
            <table className={s["table"]} data-testid="chosen">
              <thead><tr><th>{W.insurer}</th>
                <th className={s["num"]}>{W.net}</th>
                <th className={s["num"]}>{W.brokerFee}</th>
                <th className={s["num"]}>{W.vat}</th>
                <th className={s["num"]}>{W.total}</th><th /></tr></thead>
              <tbody>{q.options.map((o) => {
                const t = totals.find((y) => y.optionId === o.id)!;
                return (
                  <tr key={o.id}>
                    <td>{o.insurerName}{q.recommendedId === o.id &&
                      <> <StatusPill tone="ok">{W.recommended}
                      </StatusPill></>}</td>
                    <td className={s["num"]}>
                      <Money value={t.netFils} size="sm" /></td>
                    <td className={s["num"]}>
                      <Money value={t.feeFils} size="sm" /></td>
                    <td className={s["num"]}>
                      <Money value={t.vatFils} size="sm" /></td>
                    <td className={s["num"]}>
                      <Money value={t.totalFils} size="sm" /></td>
                    <td>{draft && <span className={s["row"]}>
                      <Button variant="quiet" size="s" onClick={() =>
                        attempt(() => setQ(pq.setRecommended(q, o.id)))}>
                        {W.markRecommended}</Button>
                      <Button variant="quiet" size="s" onClick={() =>
                        setQ(pq.removeOption(q, o.id))}>
                        {W.removeOption}</Button></span>}</td>
                  </tr>);
              })}</tbody>
            </table>
          </div>)}
        {draft && <div className={s["two"]}>
          <Field label={W.brokerFee}>
            <input value={fee} inputMode="numeric" data-testid="fee"
              onChange={(e) => {
                setFee(e.target.value);
                const f = aedToFils(e.target.value);
                if (f !== null) attempt(() =>
                  setQ(pq.setBrokerFee(q, f)));
              }} /></Field></div>}
      </section>
      <section className={s["card"]} aria-labelledby="pq-survey"
        data-testid="survey">
        <h2 id="pq-survey" className={s["h2"]}>{W.surveyTitle}</h2>
        <p><StatusPill tone={q.survey.required ? "warn" : "ok"}>
          {q.survey.required ? W.surveyYes : W.surveyNo}</StatusPill></p>
        {q.survey.reasons.length > 0 && <ul className={s["recs"]}>
          {q.survey.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
        <Field label={W.surveyNote}>
          <textarea value={q.survey.note} disabled={!draft}
            data-testid="survey-note" onChange={(e) =>
              setQ(pq.setSurvey(q, { ...q.survey,
                note: e.target.value }))} /></Field>
        <h3 className={s["name"]}>{W.surveyRecs}</h3>
        <ul className={s["recs"]}>{q.survey.recommendations.map((r) => (
          <li key={r}>{r}</li>))}</ul>
        {draft && <div className={s["row"]}><Button variant="quiet"
          onClick={() => setQ(pq.setSurvey(q, surveyFor(q.risk)))}>
          {W.reasons}</Button></div>}
      </section>
      {problem !== "" && <p role="alert" className={s["error"]}>
        {problem}</p>}
      {say1 !== "" && <p role="status" className={s["note"]}>{say1}</p>}
      <div className={s["row"]}>
        {draft && <Button variant="secondary" onClick={() =>
          put(q, "save")}>{W.saveDraft}</Button>}
        {draft && <Button variant="primary" onClick={() => attempt(() => {
          const next = pq.issue(q, x.today);
          put(next, "issue");
        })}>{W.issue}</Button>}
        {(q.status === "issued" || q.status === "shared") &&
          !x.readOnly && <>
          <Button variant="primary" data-testid="share"
            onClick={() => attempt(() =>
              put(pq.share(q, x.today), "share"))}>{W.share}</Button>
          <Button variant="quiet" onClick={() =>
            put(pq.revise(q), "revise")}>{W.revise}</Button></>}
      </div>
      {q.validUntil !== null && <p className={s["note"]}>
        {say("validUntil", { day: day(q.validUntil) })}
        {q.shares.length > 0 && ` ${say("shared", { day: day(q.shares[
          q.shares.length - 1]!.on) })}`}</p>}
      {q.status === "accepted" && chosen !== undefined && (
        <section className={s["card"]} aria-labelledby="pq-bind"
          data-testid="bind">
          <h2 id="pq-bind" className={s["h2"]}>{W.bindTitle}</h2>
          <p className={s["sub"]}>{say("accepted", { day: day(
            q.acceptance!.on) })} {chosen.insurerName}.</p>
          <ol className={s["steps"]}>
            {(["placing", "cover-confirmed", "issued", "paid"] as const)
              .map((k, i) => {
                const at = placement === undefined ? -1
                  : ["placing", "cover-confirmed", "issued", "paid"]
                    .indexOf(stepOf(placement));
                return (<li key={k} className={s["step"]}>
                  <span className={`${s["dot"]} ${i <= at ? s["dotOn"]
                    : ""}`} aria-hidden="true" />
                  {STEP_NAME[k]}</li>);
              })}
          </ol>
          {placement === undefined && !x.readOnly && <Button
            variant="primary" data-testid="place" onClick={() =>
              x.dispatch({ type: "bkp-place", quoteId: q.id, by: x.me,
                on: x.today })}>{W.place}</Button>}
          {placement !== undefined && stepOf(placement) === "placing" &&
            !x.readOnly && <Button variant="primary" onClick={() =>
              x.dispatch({ type: "bkp-confirm", id: placement.id,
                by: x.me, on: x.today })}>{W.confirm}</Button>}
          {placement !== undefined && stepOf(placement) ===
            "cover-confirmed" && !x.readOnly && <Button variant="primary"
            data-testid="issue-policy" onClick={() =>
              x.dispatch({ type: "bkp-issue", id: placement.id,
                by: x.me, on: x.today })}>{W.issuePolicy}</Button>}
          {placement !== undefined && placement.policyNo !== null && <>
            <p>{placement.policyNo}{policy !== undefined && <>{" "}
              <a className={s["link"]} href={hrefOf("broker-property",
                "p", policy.id)}>{W.open}</a></>}</p>
            {invoice !== undefined && <p className={s["sub"]}>
              {say("invoice", { no: invoice.inv.invoiceNo })}.{" "}
              {W.invoiceNote}</p>}
            <p className={s["sub"]}><strong>{W.commission}</strong>:{" "}
              {say("commissionNote", { amount: aedText(
                expectedCommission(chosen.netFils, chosen.insurerId)),
              pct: pctOfBp(commissionBpsOf(chosen.insurerId)) })}</p></>}
          {placement !== undefined && stepOf(placement) === "issued" &&
            !x.readOnly && <Button variant="secondary" onClick={() =>
              x.dispatch({ type: "bkp-paid", id: placement.id,
                by: x.me, on: x.today })}>{W.markPaid}</Button>}
        </section>)}
    </div>);
}
