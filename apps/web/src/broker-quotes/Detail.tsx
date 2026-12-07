import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import {
  QuoteBuilderError, accept, decline, expire, revise, share, totals,
  type Channel, type Quotation, type QuotationVersion,
} from "../quotebuilder";
import { brokerBook } from "../broker-clients/source";
import { deskOppHref, deskOppsOf, oppRef } from "../broker-links/model";
import { dayWords } from "../broker-links/text";
import { useLocale } from "../i18n/LocaleProvider";
import { useLinks } from "../broker-links/useLinks";
import { oppLine } from "./opp";
import { RecordLink } from "../broker-links/RecordLink";
import { DownloadPdf } from "../pdf";
import { Card } from "../ui/kit";
import { PageHead, StatusPill } from "../ui/templates";
import b from "../ui/button.module.css";
import { quotationDoc } from "./docs";
import { SelectField } from "./fields";
import { clientName, metaOf, pastDay, quoteOf } from "./model";
import { Picked } from "./Picked";
import type { BqBinding } from "./state";
import { useBq, type Desk } from "./useBq";
import {
  CHANNEL_WORD, DEMO_SEND, RELATION_WORD, STATUS_WORD, W,
} from "./words";
import s from "./bq.module.css";
import tp from "../ui/templates/templates.module.css";

const SHARE_VIA = [["email", "Email"], ["whatsapp", "WhatsApp"]] as const;
const ACCEPT_VIA = [["email", "Email"], ["whatsapp", "WhatsApp"],
  ["phone", "Phone"], ["in_person", "In person"],
  ["portal", "Client app"]] as const;

/** `#/broker/quotes/<id>`: an issued quotation and what can be done. */
export function Detail(p: { id: string }) {
  const bqx = useBq();
  const { lang } = useLocale();
  const link = useLinks();
  const cur = quoteOf(bqx.bq, p.id)!;
  const [seen, setSeen] = useState<number | null>(null);
  const [via, setVia] = useState<Channel>("whatsapp");
  const [takeVia, setTakeVia] = useState<Channel>("email");
  const [pick, setPick] = useState(cur.recommendedId ?? "");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const old = seen !== null && seen !== cur.version;
  const v: QuotationVersion | Quotation = seen === null ? cur
    : cur.history.find((h) => h.version === seen) ?? cur;
  const q: Quotation = { ...v, history: seen === null ? cur.history
    : [] };
  const meta = metaOf(bqx.bq, cur.id);
  const renewed = meta.renewOf === null ? undefined
    : brokerBook().policies.find((x) => x.id === meta.renewOf);
  const opp = meta.oppId === null ? undefined
    : brokerBook().opportunities.find((o) => o.id === meta.oppId);
  const oppOn = oppLine({ book: brokerBook(), oppId: meta.oppId,
    quoteId: cur.id, desk: deskOppsOf(bqx.state) });
  const deskHref = oppOn.kind === "desk" && oppOn.id !== null
    && link({ kind: "opportunity", id: "x", lead: false }) !== null
    ? deskOppHref(oppOn.id) : null;
  const deskOf = (qt: Quotation, o: Quotation["options"][number]): Desk => {
    const t = totals(qt).find((x) => x.optionId === o.id)!;
    const motor = qt.risk.line === "motor";
    const base = { oppId: meta.oppId, quoteId: qt.id, by: bqx.by,
      on: bqx.today };
    return { accept: { type: "broker-desk-accept", ...base,
      clientName: clientName(qt.clientRef).replace(" (prospect)", ""),
      offerType: motor ? "motor-comprehensive" : "medical-individual",
      offerLabel: motor ? "Motor" : "Medical", insurerName: o.insurerName,
      planName: o.product, premiumFils: Number(t.premium + t.addOns),
      feeFils: Number(qt.brokerFee), validUntil: qt.validUntil ?? bqx.today },
    undo: { type: "broker-desk-unaccept", ...base } };
  };
  const open = cur.status === "issued" || cur.status === "shared";
  const live = !bqx.readOnly && !old;
  const step = (f: () => Quotation, step: Parameters<
    typeof bqx.put>[0], say: string, detail?: string,
  bind?: BqBinding, desk?: Desk): void => {
    try {
      const next = f();
      bqx.put(step, next, say, { meta, ...(detail === undefined ? {}
        : { detail }), ...(bind === undefined ? {} : { bind }),
      ...(desk === undefined ? {} : { desk }) });
      setError(null);
      if (step === "revise") navigate("broker", "quotes", next.id);
    } catch (e) {
      if (!(e instanceof QuoteBuilderError)) throw e;
      setError(e.message);
    }
  };
  const taken = cur.acceptance === null ? null
    : cur.options.find((o) => o.id === cur.acceptance!.optionId) ?? null;
  const versions = [cur, ...[...cur.history].reverse()];
  // An older version never keeps the newer version's answer: once v2
  // is accepted (or declined), v1 reads "Replaced by version 2".
  const shownStatus = q.version === cur.version ? cur.status : "replaced";
  const statusText = shownStatus === "replaced"
    ? W.replacedBy(cur.version) : STATUS_WORD[cur.status];
  const lastShare = q.shares.length === 0 ? null
    : q.shares[q.shares.length - 1]!;
  return (
    <div className={tp.page}>
      <PageHead title={`Quotation ${cur.id}, version ${q.version}`}
        lede={`For ${clientName(cur.clientRef)}. ${cur.risk.line ===
          "motor" ? "Motor" : "Medical"} cover. ${DEMO_SEND}`}
        badge={<StatusPill tone={shownStatus === "accepted" ? "done"
          : "warn"} pill>{statusText}</StatusPill>}
        back={{ label: W.quotations, href: hrefOf("broker", "quotes") }}
        actions={<span className={s.downloads}><DownloadPdf menu={false}
          label={W.downloadPdf}
          doc={() => quotationDoc(q, bqx.today)} /></span>}
        />
      {old && (
        <p className={s.banner} role="status">{W.looking(q.version)}{" "}
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setSeen(null)}>{W.backTo(cur.version)}
          </button></p>)}
      {pastDay(cur, bqx.today) && !old && (
        <p className={s.banner} role="status">
          {W.pastValid(cur.validUntil === null ? null
            : dayWords(cur.validUntil, lang))}</p>)}
      <Card as="section" container pad="md" ariaLabel="Quotation facts">
        <dl className={s.totals}>
          <div><dt>{W.client}</dt><dd>
            {cur.clientRef.startsWith("prospect:")
              ? clientName(cur.clientRef)
              : <RecordLink to={{ kind: "client", id: cur.clientRef }}>
                {clientName(cur.clientRef)}</RecordLink>}</dd></div>
          <div><dt>{W.validUntil}</dt><dd>{q.validUntil === null ? W.notIssued
            : dayWords(q.validUntil, lang)}</dd>
          </div>
          <div><dt>{W.issuedOn}</dt><dd>{q.issuedOn === null ? W.notIssued
            : dayWords(q.issuedOn, lang)}</dd></div>
          <div><dt>{W.opportunity}</dt><dd>{opp !== undefined
            ? <RecordLink to={oppRef(opp)}>{oppOn.text}</RecordLink>
            : deskHref !== null ? <a href={deskHref}>{oppOn.text}</a>
              : oppOn.text !== "" ? oppOn.text : W.noneLinked}</dd>
          </div>
          {meta.renewOf !== null && <div><dt>{W.renewsPolicy}</dt>
            <dd>{renewed === undefined ? meta.renewOf
              : <RecordLink to={{ kind: "policy", id: renewed.id,
                clientId: renewed.clientId }}>{renewed.policyNo}
              </RecordLink>}</dd></div>}
          {q.shares.map((x, i) => (
            <div key={i}><dt>{W.shared}</dt><dd>{dayWords(x.on, lang)}, by{" "}
              {CHANNEL_WORD[x.channel] ?? x.channel}</dd></div>))}
          {q.acceptance !== null && (
            <div><dt>{W.clientsChoice}</dt><dd>{taken?.insurerName ??
              q.acceptance.optionId}, {dayWords(q.acceptance.at, lang)}, by{" "}
            {CHANNEL_WORD[q.acceptance.channel]}</dd></div>)}
          {q.declined !== null && (
            <div><dt>{W.declined}</dt><dd>{dayWords(q.declined.at, lang)}:{" "}
              {q.declined.reason}</dd></div>)}
        </dl>
        {!old && cur.status === "shared" && lastShare !== null && (
          <p className={s.banner} role="status">
            {W.shareWaiting(dayWords(lastShare.on, lang))}</p>)}
        {q.risk.line === "medical" && (
          <div><h3 className={s.h2}>{W.peopleCovered}</h3>
            <ul className={s.terms} role="list">
              {q.risk.members.map((m, i) => (
                <li key={i}>{`${i + 1}. ${RELATION_WORD[m.relation] ??
                  m.relation}, ${W.age(m.ageBand)}`}</li>))}</ul></div>)}
        {cur.status === "accepted" && ((meta.oppId !== null &&
          bqx.bq.binding[meta.oppId] !== undefined) ||
          oppOn.kind === "desk") && (
          <p className={s.banner} role="status">{W.atBinding(oppOn.text,
            taken?.insurerName ?? W.theInsurer,
            taken?.insurerName ?? W.anOption,
            q.acceptance === null ? ""
              : dayWords(q.acceptance.at, lang))}</p>)}
      </Card>
      <Card as="section" container pad="md" ariaLabel="The options">
        <div className={s.stack}>
          <h2 className={s.h2}>{W.theOptions}</h2>
          <Picked q={q} locked onRecommend={() => undefined}
            onRemove={() => undefined} />
          {q.notes !== "" && <p className={s.muted}>{q.notes}</p>}
        </div>
      </Card>
      {versions.length > 1 && (
        <Card as="section" container pad="md" ariaLabel="Versions">
          <div className={s.stack}>
            <h2 className={s.h2}>{W.versions}</h2>
            <div className={s.bar}>
              {versions.map((x) => (
                <button key={x.version} type="button" className={s.chip}
                  aria-pressed={x.version === q.version}
                  onClick={() => setSeen(x.version === cur.version
                    ? null : x.version)}>
                  {W.version(x.version)}</button>))}
            </div>
          </div>
        </Card>)}
      {live && (
        <Card as="section" container pad="md" ariaLabel="Next step">
          <div className={s.stack}>
            <h2 className={s.h2}>{W.whatYouCanDo}</h2>
            {open && (
              <div className={s.bar}>
                <SelectField label={W.shareBy} value={via}
                  options={SHARE_VIA} onChange={setVia} />
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => {
                    step(() => share(cur, { on: bqx.today, channel: via }),
                      "share", `Shared ${cur.id} by ${CHANNEL_WORD[via]} ` +
                      "(simulated).", `By ${CHANNEL_WORD[via]}.`);
                    setSent(`Demo: a message with ${cur.id} would go to ` +
                      `${clientName(cur.clientRef)} by ${CHANNEL_WORD[via]
                      }. Nothing was sent.`);
                  }}>{W.shareWithClient}</button>
              </div>)}
            {sent !== null && <p className={s.honest} role="status">{sent}
              </p>}
            {open && (
              <div className={s.bar}>
                <SelectField label={W.clientChose} value={pick}
                  options={cur.options.map((o) =>
                    [o.id, `${o.insurerName}, ${o.product}`] as const)}
                  onChange={setPick} />
                <SelectField label={W.toldBy} value={takeVia}
                  options={ACCEPT_VIA} onChange={setTakeVia} />
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => {
                    const o = cur.options.find((x) => x.id === pick);
                    step(() => accept(cur, { optionId: pick,
                      at: `${bqx.today}T09:00`, channel: takeVia }),
                    "accept", `Recorded the client's choice on ${cur.id}.`,
                    undefined, meta.oppId === null || o === undefined
                      ? undefined : { oppId: meta.oppId, quoteId: cur.id,
                        optionId: o.id, insurerId: o.insurerId,
                        at: `${bqx.today}T09:00`, channel: takeVia },
                    o === undefined ? undefined : deskOf(cur, o));
                  }}>{W.recordAcceptance}</button>
              </div>)}
            {open && (
              <div className={s.bar}>
                <label className={s.field}>{W.declineReason}
                  <input type="text" value={reason}
                    onChange={(e) => setReason(e.target.value)} /></label>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => step(() => decline(cur, { at:
                    `${bqx.today}T09:00`, reason: reason.trim() === ""
                      ? "No reason given" : reason.trim() }), "decline",
                  `Recorded that the client declined ${cur.id}.`)}>
                  {W.recordDecline}</button>
              </div>)}
            <div className={s.bar}>
              {pastDay(cur, bqx.today) && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => step(() => expire(cur, bqx.today),
                    "expire", `Marked ${cur.id} as expired.`)}>
                  {W.markExpired}</button>)}
              {cur.status !== "accepted" && cur.status !== "declined" && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => step(() => revise(cur), "revise",
                    `Started version ${cur.version + 1} of ${cur.id}.`)}>
                  {W.newVersion}</button>)}
            </div>
            {error !== null && <p className={s.error} role="alert">{error}
              </p>}
          </div>
        </Card>)}
    </div>
  );
}

export { totals };
