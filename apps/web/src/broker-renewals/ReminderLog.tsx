import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { CHANNEL_WORD } from "../broker-comms/timeline";
import { remindersOf } from "./count";
import { A } from "./words-actions";
import s from "./renewal-actions.module.css";

/**
 * The reminders logged for one policy (from this page, the CRM list or
 * the client's messages page), newest last. Simulated, and said so.
 */
export function ReminderLog(p: { policyId: string }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const sent = remindersOf(state.brokerRenewal, p.policyId);
  if (sent.length === 0) return null;
  return (
    <ul className={s.log} aria-label={A.reminderLog}>
      {sent.map((x) => (
        <li key={x.id}>
          {A.sentLine(formatDate(x.on, lang), CHANNEL_WORD[x.channel])}
        </li>))}
    </ul>
  );
}
