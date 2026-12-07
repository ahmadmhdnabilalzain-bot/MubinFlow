import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import {
  QuoteBuilderError, accept, decline, expire, revise, share, totals,
  type Channel, type Quotation, type QuotationVersion,
} from "../quotebuilder";
import { brokerBook } from "../broker-clients/source";
import { oppRef } from "../broker-links/model";
import { RecordLink } from "../broker-links/RecordLink";
import { DownloadDoc } from "../ui/DownloadDoc";
import { Card } from "../ui/kit";
import { PageHead, StatusPill } from "../ui/templates";
import b from "../ui/button.module.css";
import { quotationDoc } from "./docs";
import { SelectField } from "./fields";
import { clientName, metaOf, pastDay, quoteOf } from "./model";
import { Picked } from "./Picked";
import type { BqBinding } from "./state";
import { useBq } from "./useBq";
import { CHANNEL_WORD, DEMO_SEND, STATUS_WORD } from "./words";
import s from "./bq.module.css";

const SHARE_VIA = [["email", "Email"], ["whatsapp", "WhatsApp"]] as const;
const ACCEPT_VIA = [["email", "Email"], ["whatsapp", "WhatsApp"],
  ["phone", "Phone"], ["in_person", "In person"],
  ["portal", "Client app"]] as const;

/** `#/broker/quotes/<id>`: an issued quotation and what can be done. */
export function Detail(p: { id: string }) {
  const bqx = useBq();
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
  const open = cur.status === "issued" || cur.status === "shared";
  const live = !bqx.readOnly && !old;
  const step = (f: () => Quotation, step: Parameters<
    typeof bqx.put>[0], say: string, detail?: string,
  bind?: BqBinding): void => {
    try {
      const next = f();
      bqx.put(step, next, say, { meta, ...(detail === undefined ? {}
        : { detail }), ...(bind === undefined ? {} : { bind }) });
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
  return (
    <div className={s.stack}>
      <PageHead title={`Quotation ${cur.id}, version ${q.version}`}
        lede={`For ${clientName(cur.clientRef)}. ${cur.risk.line ===
          "motor" ? "Motor" : "Medical"} cover. ${DEMO_SEND}`}
        badge={<StatusPill tone={cur.status === "accepted" ? "done"
          : "warn"} pill>{STATUS_WORD[cur.status]}</StatusPill>}
        back={{ label: "Quotations", href: hrefOf("broker", "quotes") }}
        actions={<DownloadDoc menu={false}
          doc={() => quotationDoc(q, bqx.today)} />} />
      {old && (
        <p className={s.banner} role="status">You are looking at version{" "}
          {q.version}, kept as it was.{" "}
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setSeen(null)}>Back to version {cur.version}
          </button></p>)}
      {pastDay(cur, bqx.today) && !old && (
        <p className={s.banner} role="status">This quotation is past its
          valid-until day ({cur.validUntil}). It can no longer be
          accepted; mark it as expired or start a new version.</p>)}
      <Card as="section" container pad="md" ariaLabel="Quotation facts">
        <dl className={s.totals}>
          <div><dt>Client</dt><dd>{cur.clientRef.startsWith("prospect:")
            ? clientName(cur.clientRef)
            : <RecordLink to={{ kind: "client", id: cur.clientRef }}>
              {clientName(cur.clientRef)}</RecordLink>}</dd></div>
          <div><dt>Valid until</dt><dd>{q.validUntil ?? "Not issued"}</dd>
          </div>
          <div><dt>Issued on</dt><dd>{q.issuedOn ?? "Not issued"}</dd></div>
          <div><dt>Opportunity</dt><dd>{opp === undefined
            ? meta.oppId ?? "None linked"
            : <RecordLink to={oppRef(opp)}>{opp.id}</RecordLink>}</dd>
          </div>
          {meta.renewOf !== null && <div><dt>Renews policy</dt>
            <dd>{renewed === undefined ? meta.renewOf
              : <RecordLink to={{ kind: "policy", id: renewed.id,
                clientId: renewed.clientId }}>{renewed.policyNo}
              </RecordLink>}</dd></div>}
          {q.shares.map((x, i) => (
            <div key={i}><dt>Shared</dt><dd>{x.on} by{" "}
              {CHANNEL_WORD[x.channel] ?? x.channel}</dd></div>))}
          {q.acceptance !== null && (
            <div><dt>Client's choice</dt><dd>{taken?.insurerName ??
              q.acceptance.optionId}, {q.acceptance.at.slice(0, 10)} by{" "}
            {CHANNEL_WORD[q.acceptance.channel]}</dd></div>)}
          {q.declined !== null && (
            <div><dt>Declined</dt><dd>{q.declined.at.slice(0, 10)}:{" "}
              {q.declined.reason}</dd></div>)}
        </dl>
        {cur.status === "accepted" && meta.oppId !== null &&
          bqx.bq.binding[meta.oppId] !== undefined && (
          <p className={s.banner} role="status">Opportunity {meta.oppId}{" "}
            is now at binding. Next: the producer places the cover with{" "}
            {taken?.insurerName ?? "the insurer"}. The client sees: "You
            chose {taken?.insurerName ?? "an option"} on{" "}
            {q.acceptance?.at.slice(0, 10)}. We are arranging your cover
            with the insurer."</p>)}
      </Card>
      <Card as="section" container pad="md" ariaLabel="The options">
        <div className={s.stack}>
          <h2 className={s.h2}>The options</h2>
          <Picked q={q} locked onRecommend={() => undefined}
            onRemove={() => undefined} />
          {q.notes !== "" && <p className={s.muted}>{q.notes}</p>}
        </div>
      </Card>
      {versions.length > 1 && (
        <Card as="section" container pad="md" ariaLabel="Versions">
          <div className={s.stack}>
            <h2 className={s.h2}>Versions</h2>
            <div className={s.bar}>
              {versions.map((x) => (
                <button key={x.version} type="button" className={s.chip}
                  aria-pressed={x.version === q.version}
                  onClick={() => setSeen(x.version === cur.version
                    ? null : x.version)}>
                  Version {x.version}</button>))}
            </div>
          </div>
        </Card>)}
      {live && (
        <Card as="section" container pad="md" ariaLabel="Next step">
          <div className={s.stack}>
            <h2 className={s.h2}>What you can do</h2>
            {open && (
              <div className={s.bar}>
                <SelectField label="Share by" value={via}
                  options={SHARE_VIA} onChange={setVia} />
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => {
                    step(() => share(cur, { on: bqx.today, channel: via }),
                      "share", `Shared ${cur.id} by ${CHANNEL_WORD[via]} ` +
                      "(simulated).", `By ${CHANNEL_WORD[via]}.`);
                    setSent(`Demo: a message with ${cur.id} would go to ` +
                      `${clientName(cur.clientRef)} by ${CHANNEL_WORD[via]
                      }. Nothing was sent.`);
                  }}>Share with the client</button>
              </div>)}
            {sent !== null && <p className={s.honest} role="status">{sent}
              </p>}
            {open && (
              <div className={s.bar}>
                <SelectField label="The client chose" value={pick}
                  options={cur.options.map((o) =>
                    [o.id, `${o.insurerName}, ${o.product}`] as const)}
                  onChange={setPick} />
                <SelectField label="Told us by" value={takeVia}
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
                        at: `${bqx.today}T09:00`, channel: takeVia });
                  }}>Record acceptance</button>
              </div>)}
            {open && (
              <div className={s.bar}>
                <label className={s.field}>Reason, if the client says no
                  <input type="text" value={reason}
                    onChange={(e) => setReason(e.target.value)} /></label>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => step(() => decline(cur, { at:
                    `${bqx.today}T09:00`, reason: reason.trim() === ""
                      ? "No reason given" : reason.trim() }), "decline",
                  `Recorded that the client declined ${cur.id}.`)}>
                  Record a decline</button>
              </div>)}
            <div className={s.bar}>
              {pastDay(cur, bqx.today) && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => step(() => expire(cur, bqx.today),
                    "expire", `Marked ${cur.id} as expired.`)}>
                  Mark as expired</button>)}
              {cur.status !== "accepted" && cur.status !== "declined" && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => step(() => revise(cur), "revise",
                    `Started version ${cur.version + 1} of ${cur.id}.`)}>
                  Make a new version</button>)}
            </div>
            {error !== null && <p className={s.error} role="alert">{error}
              </p>}
          </div>
        </Card>)}
    </div>
  );
}

export { totals };
