import { useState } from "react";
import { useDemo } from "../demo/state";
import { useMakerChecker } from "../demo/makerChecker";
import { useLocale } from "../i18n/LocaleProvider";
import { addDays, type BrokerClient } from "../broker-clients/source";
import b from "../ui/button.module.css";
import { useLinks } from "./useLinks";
import { ADD_FOLLOW_UP, FOLLOW_UP_ADDED, START_QUOTATION, followUpSubject,
  pick } from "./words";
import s from "./links.module.css";

/** Days from today a cross-sell follow-up falls due. */
const DUE_IN_DAYS = 3;

/**
 * What to do with a cross-sell suggestion, beside it: start a panel
 * quotation for the cover the client lacks (client filled in), or add
 * a follow-up task for the client's handler. Each is drawn only when
 * this seat may do it (the same rule as every cross link).
 */
export function CrossActions(p: { client: BrokerClient;
  line: "motor" | "medical" }) {
  const { client, line } = p;
  const { lang } = useLocale();
  const { dispatch } = useDemo();
  const mc = useMakerChecker();
  const link = useLinks();
  const [done, setDone] = useState(false);
  const quote = link({ kind: "quotation", id: "new" });
  const mayTask = link({ kind: "opportunity", id: "any", lead: false });
  if (quote === null && mayTask === null) return null;
  const add = (): void => {
    dispatch({ type: "broker-desk-follow-up", clientId: client.id,
      clientName: client.name, email: client.email, phone: client.phone,
      handler: client.handler,
      subject: followUpSubject(client.name, line, lang),
      due: addDays(mc.today, DUE_IN_DAYS), by: mc.makerId, on: mc.today });
    setDone(true);
  };
  return (
    <span className={s.bar}>
      {quote !== null && (
        <a className={`${b.btn} ${b.secondary}`}
          href={`${quote}?client=${encodeURIComponent(client.id)}&line=${
            line}`}>{pick(START_QUOTATION, lang)}</a>)}
      {mayTask !== null && !done && (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={add}>{pick(ADD_FOLLOW_UP, lang)}</button>)}
      {done && <span role="status">{pick(FOLLOW_UP_ADDED, lang)}</span>}
    </span>
  );
}
