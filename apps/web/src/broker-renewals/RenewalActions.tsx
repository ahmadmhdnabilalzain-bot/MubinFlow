import { useState } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { useToast } from "../ui/Toast";
import b from "../ui/button.module.css";
import { clientHref, renewQuoteHref } from "./routes";
import { reminderText } from "./remind";
import type { RenewalRow } from "./schedule";
import {
  LOST_REASONS, NOTE_MAX, outcomeError, type LostReasonId,
} from "./state";
import { buildBrokerBook } from "./source";
import { A } from "./words-actions";
import s from "./renewal-actions.module.css";

/**
 * The actions on one renewal row, the same on the renewals page and on
 * the CRM renewals list: open the client and the policy, send a
 * reminder (simulated and logged on the client's messages and on the
 * renewal's reminder log), start the renewal quotation, mark it
 * renewed, or mark it lost with a reason. Every action writes the one
 * renewal store, so every count moves.
 */
export const policyHref = (clientId: string, policyId: string): string =>
  `#/broker/clients/${clientId}/policy/${policyId}`;

export function RenewalActions(p: { row: RenewalRow; canAct: boolean }) {
  const { row: r } = p;
  const { state, dispatch } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const [lostOpen, setLostOpen] = useState(false);
  const [reason, setReason] = useState<LostReasonId | "">("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const can = p.canAct && state.readOnly !== true;
  const today = buildBrokerBook().today;

  const send = (): void => {
    const book = buildBrokerBook();
    const client = book.clients.find((c) => c.id === r.clientId);
    if (client === undefined) return;
    const body = reminderText(book, client, r,
      (iso) => formatDate(iso, lang));
    if (body === null) return;
    dispatch({ type: "broker-comms-send", message: {
      clientId: r.clientId, channel: r.channel, at: `${today}T10:00`,
      by: state.role, template: "renewal-reminder", body,
      consent: false, recorded: false } });
    dispatch({ type: "broker-renewal-remind", reminder: {
      policyId: r.policyId, clientId: r.clientId, channel: r.channel,
      on: today, by: state.role } });
    toast.show(A.sentToast);
  };
  const renewed = (): void => {
    dispatch({ type: "broker-renewal-close", outcome: {
      policyId: r.policyId, clientId: r.clientId, outcome: "renewed",
      reason: null, note: "", by: state.role, on: today } });
    toast.show(A.renewedToast);
  };
  const lost = (): void => {
    const outcome = { policyId: r.policyId, clientId: r.clientId,
      outcome: "lost" as const, reason: reason === "" ? null : reason,
      note, by: state.role, on: today };
    const bad = outcomeError(outcome);
    if (bad !== null) { setError(bad); return; }
    dispatch({ type: "broker-renewal-close", outcome });
    toast.show(A.lostToast);
  };
  const id = `lost-${r.policyId}`;
  return (
    <div className={s.wrap}>
      <div className={s.acts}>
        <a className={`${b.btn} ${b.secondary}`}
          href={clientHref(r.clientId)}>{A.openClient}</a>
        <a className={`${b.btn} ${b.secondary}`}
          href={policyHref(r.clientId, r.policyId)}>{A.openPolicy}</a>
        {can && <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={send}>{A.sendReminder}</button>}
        <a className={`${b.btn} ${b.primary}`}
          href={renewQuoteHref(r.policyId)}>{A.startRenewal}</a>
        {can && <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={renewed}>{A.markRenewed}</button>}
        {can && <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-expanded={lostOpen}
          onClick={() => setLostOpen(!lostOpen)}>{A.markLost}</button>}
      </div>
      {lostOpen && can && (
        <form className={s.lost} aria-labelledby={`${id}-t`}
          onSubmit={(e) => { e.preventDefault(); lost(); }}>
          <p id={`${id}-t`} className={s.lostTitle}>{A.lostTitle}</p>
          <label className={s.field}>{A.reason}
            <select value={reason} onChange={(e) => {
              setReason(e.target.value as LostReasonId | "");
              setError(null);
            }}>
              <option value="">{A.pickReason}</option>
              {LOST_REASONS.map((x) => (
                <option key={x.id} value={x.id}>{x.word}</option>))}
            </select></label>
          <label className={s.field}>
            {reason === "other" ? A.noteOther : A.note}
            <textarea rows={2} maxLength={NOTE_MAX} value={note}
              onChange={(e) => setNote(e.target.value)} /></label>
          {error !== null && <p className={s.error} role="alert">{error}</p>}
          <div className={s.acts}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {A.confirmLost}</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => { setLostOpen(false); setError(null); }}>
              {A.cancel}</button>
          </div>
        </form>)}
    </div>
  );
}
