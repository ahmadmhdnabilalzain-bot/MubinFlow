import { useEffect, useMemo, useState, type FormEvent } from "react";
import { BROKER_NOW, BROKER_TODAY, type Channel } from "./source";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Empty, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { useClientRefusal } from "../broker-clients/live";
import { W as BOOK_WORDS } from "../broker-book/words";
import { useBrokerBook } from "./book";
import { takeDraft } from "./draft";
import s from "./comms.module.css";
import { allRows, threadOf, CHANNEL_WORD, type TimelineRow }
  from "./timeline";
import { snapshotOf } from "../broker-compliance/store";
import { CHANNEL_PURPOSE, channelBlock, recordingState, sendVerdict,
  type MessageKind } from "./rules";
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
  const refused = useClientRefusal(p.clientId);
  const client = book.clients.find((c) => c.id === p.clientId);
  const rows = useMemo(() => allRows(book.messages, state.brokerSent),
    [book, state.brokerSent]);
  const thread: TimelineRow[] = useMemo(() => threadOf(rows, p.clientId)
    .reverse(), [rows, p.clientId]);
  // Words handed over by the staff assistant open as the broker's own.
  const [seed] = useState(() => takeDraft(p.clientId));
  const [pick, setPick] = useState<Choice>(seed === null
    ? "renewal-reminder" : "free");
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
  // The one consent store: the data set's answers with this session's.
  const snap = useMemo(() => snapshotOf(book, state.brokerConsentAdded,
    p.clientId), [book, state.brokerConsentAdded, p.clientId]);
  const consent = snap.call_recording;
  const rec = recordingState(snap);

  const [chosen, setChannel] = useState<Channel>("whatsapp");
  const [freeKind, setFreeKind] = useState<MessageKind>("marketing");
  const [record, setRecord] = useState(true);
  const [body, setBody] = useState(seed ?? "");
  // A channel the client closed is never the one in use.
  const channel: Channel = channelBlock(snap, chosen).ok ? chosen
    : CHANNELS.find((c) => channelBlock(snap, c).ok) ?? chosen;
  const kind: MessageKind = pick === "free" ? freeKind : "service";
  const verdict = sendVerdict(snap, channel, kind);

  // A template fills the text box; the broker's own words stay as typed.
  useEffect(() => {
    if (pick === "free") return;
    const r = renderTemplate(templateById(pick).text, vars);
    setBody(r.ok ? r.text : "");
  }, [pick, vars]);

  if (refused !== null) {
    return <Empty title={BOOK_WORDS.notInBook} why={refused} />;
  }
  if (client === undefined) {
    return <Empty title={EN.notFound} />;
  }

  const filled = pick === "free" ? null
    : renderTemplate(templateById(pick).text, vars);
  const missing = filled !== null && !filled.ok;
  const isCall = channel === "call";
  const readOnly = state.readOnly === true;
  const canSend = !readOnly && body.trim() !== "" && !missing
    && verdict.ok;
  const recorded = isCall && rec === "on" && record;
  const when = (at: string | null): string =>
    formatDate((at ?? "").slice(0, 10), lang);
  const closed = CHANNELS.filter((c) => !channelBlock(snap, c).ok)
    .map((c) => `${CHANNEL_WORD[c]}: consent withdrawn on ${
      when(snap[CHANNEL_PURPOSE[c]!].at)}.`);
  const blockedText = verdict.ok ? null
    : (verdict.why === "marketing" ? EN.blockedMarketing
      : EN.blockedChannel).replace("{when}", formatDate(verdict.since,
      lang)).replace("{channel}", CHANNEL_WORD[channel]);

  const onSend = (e: FormEvent): void => {
    e.preventDefault();
    if (!canSend) return;
    dispatch({ type: "broker-comms-send", message: {
      clientId: client.id, channel, at: BROKER_NOW,
      by: state.role, template: pick, body: body.trim(),
      consent: isCall ? rec === "on" : false, recorded } });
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
          {consent.status === "none" ? EN.consentNone
            : `${consent.status === "given" ? EN.consentGiven
              : EN.consentWithdrawn}. ${EN.consentAt} ${when(consent.at)}`}
        </p>
        <p className={s.note}>{EN.consentRule}</p>
        <p className={s.note}>{closed.length === 0 ? EN.channelsNone
          : closed.join(" ")}</p>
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
                <option key={c} value={c} disabled={!channelBlock(snap,
                  c).ok}>{channelBlock(snap, c).ok ? CHANNEL_WORD[c]
                  : EN.channelOff.replace("{channel}", CHANNEL_WORD[c])}
                </option>
              ))}
            </select>
          </label>
          {pick === "free" && (
            <label className={s.field}>{EN.kindLabel}
              <select className={s.control} value={freeKind}
                onChange={(e) => setFreeKind(
                  e.target.value as MessageKind)}>
                <option value="service">{EN.kindService}</option>
                <option value="marketing">{EN.kindMarketing}</option>
              </select>
            </label>
          )}
          {isCall && (
            <label className={s.field}>
              <span className={s.check}>
                <input type="checkbox" checked={rec === "on" && record}
                  disabled={rec !== "on"}
                  onChange={(e) => setRecord(e.target.checked)} />
                {EN.recordLabel}
              </span>
              <span className={s.note} data-testid="bc-record-note">
                {rec === "on" ? EN.recordOn
                  : rec === "withdrawn" ? EN.recordWithdrawn.replace(
                    "{when}", when(consent.at)) : EN.recordNone}
              </span>
            </label>
          )}
          <label className={s.field}>{EN.sendBody}
            <textarea className={s.control} value={body} rows={4}
              onChange={(e) => setBody(e.target.value)} />
          </label>
          {missing && <p className={s.note}>{EN.sendMissing}</p>}
          {blockedText !== null && (
            <p className={s.note} role="alert" data-testid="bc-blocked">
              {blockedText}
            </p>
          )}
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
