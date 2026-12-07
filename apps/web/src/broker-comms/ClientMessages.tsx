import { useEffect, useMemo, useState, type FormEvent } from "react";
import { BROKER_TODAY, type Channel } from "./source";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Empty, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { useBrokerBook } from "./book";
import s from "./comms.module.css";
import { recordingConsentOf, allRows, threadOf, CHANNEL_WORD,
  type TimelineRow } from "./timeline";
import { templateVars, contactName, reminderVars } from "./vars";
import { openRenewals } from "../broker-renewals/count";
import { dueRowOf } from "../broker-renewals/remind";
import { renderTemplate, templateById, TEMPLATES, type TemplateId }
  from "./templates";
import { EN } from "./words";

const CHANNELS: readonly Channel[] = ["whatsapp", "sms", "email", "call"];
type Choice = TemplateId | "free";

/**
 * One client's conversation: the consent in force, the timeline newest
 * first, and the send form (a template or the broker's own words). A
 * send is simulated and recorded; a call is logged, and recorded only
 * while the client's recording consent is given.
 */
export function ClientMessages(p: { clientId: string }) {
  const { lang } = useLocale();
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const book = useBrokerBook();
  const client = book.clients.find((c) => c.id === p.clientId);
  const [pick, setPick] = useState<Choice>("renewal-reminder");
  const [channel, setChannel] = useState<Channel>("whatsapp");
  const [body, setBody] = useState("");
  const rows = useMemo(() => allRows(book.messages, state.brokerSent),
    [book, state.brokerSent]);
  const thread: TimelineRow[] = useMemo(() => threadOf(rows, p.clientId)
    .reverse(), [rows, p.clientId]);
  // The renewal reminder is built from the policy that is due, not the
  // client's first live one; its end date is written in words.
  const due = useMemo(() => dueRowOf(openRenewals(book,
    state.brokerRenewal), p.clientId), [book, state.brokerRenewal,
    p.clientId]);
  const vars = useMemo(() => {
    if (client === undefined) return {};
    const dueFor = due === undefined ? undefined
      : book.policies.find((x) => x.id === due.policyId);
    return pick === "renewal-reminder" && dueFor !== undefined
      ? reminderVars(book, client, dueFor, (iso) => formatDate(iso, lang))
      : templateVars(book, client);
  }, [book, client, due, pick, lang]);
  const consent = recordingConsentOf(book.consents, p.clientId);


  // A template fills the text box; the broker's own words stay as typed.
  useEffect(() => {
    if (pick === "free") return;
    const r = renderTemplate(templateById(pick).text, vars);
    setBody(r.ok ? r.text : "");
  }, [pick, vars]);

  if (client === undefined) {
    return <Empty title={EN.notFound} />;
  }

  const filled = pick === "free" ? null
    : renderTemplate(templateById(pick).text, vars);
  const missing = filled !== null && !filled.ok;
  const isCall = channel === "call";
  const readOnly = state.readOnly === true;
  const canSend = !readOnly && body.trim() !== "" && !missing;

  const onSend = (e: FormEvent): void => {
    e.preventDefault();
    if (!canSend) return;
    const consented = consent?.granted === true;
    dispatch({ type: "broker-comms-send", message: {
      clientId: client.id, channel, at: `${BROKER_TODAY}T09:00`,
      by: state.role, template: pick, body: body.trim(),
      consent: isCall ? consented : false,
      recorded: isCall && consented } });
    // A renewal reminder is also logged on the renewal, so the
    // renewals page and the client's renewal show it was sent.
    if (pick === "renewal-reminder" && due !== undefined) {
      dispatch({ type: "broker-renewal-remind", reminder: {
        policyId: due.policyId, clientId: client.id, channel,
        on: BROKER_TODAY, by: state.role } });
    }
    toast.show(isCall ? EN.logDone : EN.sendDone);
    if (pick === "free") setBody("");
  };

  return (
    <div className={s.stack}>
      <PageHead title={contactName(client)} lede={EN.clientLede}
        back={{ label: EN.backInbox, href: "#/broker-comms/client" }}
        meta={<p className={s.demo}>{EN.demo}</p>} />

      <section className={s.panel} aria-labelledby="bc-consent">
        <h2 id="bc-consent" className={s.h2}>{EN.consentTitle}</h2>
        <p className={s.sub}>
          {consent === null ? EN.consentNone
            : consent.granted
              ? `${EN.consentGiven}. ${EN.consentAt} ${
                formatDate(consent.at.slice(0, 10), lang)}`
              : `${EN.consentWithdrawn}. ${EN.consentAt} ${
                formatDate(consent.at.slice(0, 10), lang)}`}
        </p>
        <p className={s.note}>{EN.consentRule}</p>
      </section>

      <section className={s.panel} aria-labelledby="bc-send">
        <h2 id="bc-send" className={s.h2}>{EN.sendTitle}</h2>
        {readOnly && <p className={s.note}>{EN.readOnly}</p>}
        <form className={s.stack} onSubmit={onSend}>
          <label className={s.field}>{EN.sendTemplate}
            <select className={s.control} value={pick}
              onChange={(e) => setPick(e.target.value as Choice)}>
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
              <option value="free">{EN.sendFree}</option>
            </select>
          </label>
          <label className={s.field}>{EN.sendChannel}
            <select className={s.control} value={channel}
              onChange={(e) => setChannel(e.target.value as Channel)}>
              {CHANNELS.map((c) => (
                <option key={c} value={c}>{CHANNEL_WORD[c]}</option>
              ))}
            </select>
          </label>
          <label className={s.field}>{EN.sendBody}
            <textarea className={s.control} value={body} rows={4}
              onChange={(e) => setBody(e.target.value)} />
          </label>
          {missing && <p className={s.note}>{EN.sendMissing}</p>}
          <div className={s.actions}>
            <button type="submit" disabled={!canSend}>
              {isCall ? EN.logCall : EN.sendButton}
            </button>
          </div>
        </form>
      </section>

      <section className={s.panel} aria-labelledby="bc-timeline">
        <h2 id="bc-timeline" className={s.h2}>{EN.timelineTitle}</h2>
        {thread.length === 0 ? <p className={s.note}>{EN.timelineEmpty}
          </p> : (
          <ol className={s.thread}>
            {thread.map((r) => (
              <li key={r.id} className={s.line}>
                <div className={s.meta}>
                  <span>{formatDate(r.day, lang)} {r.time}</span>
                  <span>{CHANNEL_WORD[r.channel]}</span>
                  <span>{r.direction === "out" ? EN.toClient
                    : EN.fromClient}</span>
                  {r.simulated && <span className={s.tag}>
                    {EN.simulatedTag}</span>}
                  {r.kind === "quote_shared" && <span>{EN.quoteShared}
                    </span>}
                  {r.kind === "quote_accepted" && <span>
                    {EN.quoteAccepted}</span>}
                  {r.kind === "renewal_reminder" && <span>
                    {EN.renewalReminder}</span>}
                  {r.channel === "call" && <span>
                    {r.recorded ? EN.recorded : EN.notRecorded}</span>}
                  {r.durationSec !== null && <span>
                    {Math.ceil(r.durationSec / 60)} {EN.minutes}</span>}
                </div>
                <p className={s.body}>{r.summary}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
