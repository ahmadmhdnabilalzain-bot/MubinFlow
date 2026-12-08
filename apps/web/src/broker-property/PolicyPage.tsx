import { DownloadPdf } from "../pdf";
import { Button } from "../ui/Button";
import { Money } from "../ui/Money";
import { StatusPill } from "../ui/templates";
import { Outside } from "../pay/parts";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { hrefOf } from "../demo/route";
import { nextStatus, type GmStatus } from "../broker-group-medical/state";
import { nextClaimStatus } from "./claims";
import { commissionBpsOf, expectedCommission, pctOfBp } from "./commission";
import { certificateDoc, scheduleDoc } from "./docs";
import { newQuote } from "./quote";
import { allPolicies } from "./state";
import { claimsOf, changesOf, locationTotal, renewalOf, aedText, placeOf }
  from "./view";
import { useProperty } from "./useProperty";
import { CLAIM_NAME, CLAIM_STATUS, COVER_NAME, END_STATUS, LINE_NAME,
  PLAN_LINE, say, W } from "./words";
import s from "./property.module.css";
import { fils } from "@payroll/engine";

const STEP_BUTTON: Partial<Record<GmStatus, string>> = {
  requested: W.stepSend, "sent-to-insurer": W.stepReply,
  confirmed: W.stepCharge, invoiced: W.stepApply,
  credited: W.stepApply };

/** `#/broker-property/p/<id>`: one company property policy, its
 * schedule and certificate (sample PDFs), the renewal at 45, 30 and 15
 * days, the expected commission, the changes and the claims. */
export function PolicyPage(p: { id: string }) {
  const { lang } = useLocale();
  const x = useProperty();
  const pol = allPolicies(x.p).find((o) => o.id === p.id);
  if (pol === undefined || !x.inBook(pol.clientId, null)) {
    return <Outside />;
  }
  const day = (iso: string): string => formatDate(iso, lang);
  const ren = renewalOf(pol, x.today);
  const changes = changesOf(x.p, pol.id);
  const claims = claimsOf(x.p, pol.id);
  const startRenewal = (): void => {
    const qid = `pq-${String(x.p.next.quote).padStart(4, "0")}`;
    const q = newQuote({ id: qid, clientRef: pol.clientId,
      clientName: pol.clientName, requestId: null, oppId: null,
      risk: { line: pol.line, activity: pol.activity,
        detail: pol.detail, locations: pol.locations,
        covers: pol.covers, limits: pol.limits, claims3y: claims.length,
        claimsFils: fils(0n) }, createdOn: x.today, by: x.me });
    x.dispatch({ type: "bkp-quote-put", q, step: "create", by: x.me,
      on: x.today });
    window.location.hash = hrefOf("broker-property", "q", qid);
  };
  return (
    <div className={s["stack"]}>
      <a className={s["link"]} href={hrefOf("broker-property")}>
        {W.back}</a>
      <div className={s["cardHead"]}>
        <div>
          <h1 className={s["title"]}>{pol.policyNo}</h1>
          <p className={s["lede"]}>{pol.clientName}. {PLAN_LINE[pol.line]}.
            {" "}{pol.insurerName}. {day(pol.start)} to {day(pol.end)}.
          </p></div>
        {ren.window !== null && <StatusPill tone="warn">
          {say("window", { n: ren.window })}</StatusPill>}
      </div>
      <dl className={s["figures"]}>
        <div className={s["figure"]}><dt>{W.net}</dt>
          <dd><Money value={pol.netFils} size="sm" /></dd></div>
        <div className={s["figure"]}><dt>{W.vat}</dt>
          <dd><Money value={pol.vatFils} size="sm" /></dd></div>
        <div className={s["figure"]}><dt>{W.total}</dt>
          <dd><Money value={pol.totalFils} size="sm" /></dd></div>
      </dl>
      <section className={s["card"]} aria-labelledby="pp-loc">
        <h2 id="pp-loc" className={s["h2"]}>{W.locationsOf}</h2>
        <div className={s["tableWrap"]}>
          <table className={s["table"]} data-testid="policy-locations">
            <tbody>{pol.locations.map((l) => (
              <tr key={l.id}><td>{placeOf(l)}</td>
                <td className={s["num"]}>
                  <Money value={fils(locationTotal(l))} size="sm" />
                </td></tr>))}</tbody>
          </table></div>
        <p className={s["sub"]}>{pol.lines.map((l) =>
          COVER_NAME[l.code]).join(", ")}</p>
      </section>
      <section className={s["card"]} aria-labelledby="pp-doc">
        <h2 id="pp-doc" className={s["h2"]}>{W.documents}</h2>
        <p className={s["sub"]}>{W.sampleNote}</p>
        <div className={s["row"]}>
          <DownloadPdf label={W.sampleSchedule} menu={false}
            doc={() => scheduleDoc(pol)} />
          <DownloadPdf label={W.sampleCertificate} menu={false}
            doc={() => certificateDoc(pol)} />
        </div>
      </section>
      <section className={s["card"]} aria-labelledby="pp-ren">
        <h2 id="pp-ren" className={s["h2"]}>{W.renewal}</h2>
        <p>{ren.days >= 0 ? say("renewalLine", { n: ren.days })
          : W.renewalEnded}</p>
        <div className={s["row"]}>
          {([45, 30, 15] as const).map((n) => (
            <StatusPill key={n} tone={ren.days >= 0 && ren.days <= n
              ? "warn" : "neutral"}>{say("window", { n })}</StatusPill>))}
        </div>
        {ren.window !== null && !x.readOnly && <Button variant="primary"
          onClick={startRenewal}>{W.renewalQuote}</Button>}
        <p className={s["sub"]}><strong>{W.commission}</strong>:{" "}
          {say("commissionNote", { amount: aedText(expectedCommission(
            pol.netFils, pol.insurerId)),
          pct: pctOfBp(commissionBpsOf(pol.insurerId)) })}</p>
      </section>
      <section className={s["inner"]} aria-labelledby="pp-end">
        <h2 id="pp-end" className={s["h2"]}>{W.endorsements}</h2>
        {changes.length === 0 ? <p className={s["note"]}>
          {W.noEndorse}</p> : (
          <ul className={s["list"]} data-testid="policy-changes">
            {changes.map((e) => {
              const to = nextStatus(e.status, e.figures.totalFils);
              const label = e.kind === "add-location"
                ? W.addLoc : W.changeSum;
              return (
                <li key={e.id} className={s["card"]}>
                  <div className={s["cardHead"]}>
                    <span className={s["name"]}>{label}:{" "}
                      {e.location.label}</span>
                    <StatusPill tone={e.status === "applied" ? "ok"
                      : "neutral"}>{END_STATUS[e.status][0]}
                    </StatusPill></div>
                  <p className={s["sub"]}>{e.requestedBy !== undefined
                    ? `${say("requestedBy", { who: e.requestedBy })}. `
                    : ""}{day(e.effectiveOn)}. {W.total}{" "}
                    <Money value={e.figures.totalFils} size="sm" /></p>
                  {to !== null && !x.readOnly && <div className={s["row"]}>
                    <Button variant="primary" onClick={() => x.dispatch({
                      type: "bkp-endorse-advance", id: e.id, to,
                      by: x.me, role: x.role, on: x.today })}>
                      {to === "credited" ? W.stepCredit
                        : STEP_BUTTON[e.status] ?? W.advance}</Button>
                    {(e.status === "requested" ||
                      e.status === "sent-to-insurer" ||
                      e.status === "confirmed") && <Button
                      variant="quiet" onClick={() => x.dispatch({
                        type: "bkp-endorse-undo", id: e.id })}>
                      {W.takeBack}</Button>}</div>}
                </li>);
            })}
          </ul>)}
      </section>
      <section className={s["inner"]} aria-labelledby="pp-clm">
        <h2 id="pp-clm" className={s["h2"]}>{W.claimsOn}</h2>
        {claims.length === 0 ? <p className={s["note"]}>
          {W.claimsNone}</p> : (
          <ul className={s["list"]} data-testid="policy-claims">
            {claims.map((c) => {
              const to = nextClaimStatus(c.status);
              return (
                <li key={c.id} className={s["card"]}>
                  <div className={s["cardHead"]}>
                    <span className={s["name"]}>{c.id}: {CLAIM_NAME[
                      c.kind]}</span>
                    <StatusPill tone={c.status === "settled" ? "ok"
                      : "neutral"}>{CLAIM_STATUS[c.status]}
                    </StatusPill></div>
                  <p className={s["sub"]}>{day(c.lossOn)}. {c.description}
                    {" "}{say("photosN", { n: c.photos.length })}.</p>
                  {to !== null && !x.readOnly && <Button variant="primary"
                    onClick={() => x.dispatch({ type: "bkp-claim-advance",
                      id: c.id, by: x.me, on: x.today })}>
                    {say("claimStep", { to: CLAIM_STATUS[to] })}</Button>}
                </li>);
            })}
          </ul>)}
      </section>
      <p className={s["note"]}>{LINE_NAME[pol.line]}. {W.demo}</p>
    </div>);
}
