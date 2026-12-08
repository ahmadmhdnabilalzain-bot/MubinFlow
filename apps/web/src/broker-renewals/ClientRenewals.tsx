import { useBook } from "../broker-book/hook";
import { useMemo, type ReactElement } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Panel } from "../broker-clients/parts";
import { CHANNEL_WORD } from "../broker-comms/timeline";
import { openRenewals } from "./count";
import { policyHref } from "./RenewalActions";
import { buildBrokerBook } from "./source";
import { lostReasonWord } from "./state";
import { RENEWAL_STATE_WORD, whenText } from "./words";
import { A } from "./words-actions";
import s from "./renewal-actions.module.css";

/**
 * The renewals block on Client 360: what is open for this client's
 * policies (from the one renewal store), the reminders logged and the
 * outcome when one was recorded, with the reason for a lost renewal.
 */
export function ClientRenewals(p: { scope: ReadonlySet<string> }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const store = state.brokerRenewal;
  const { scoped } = useBook();
  const book = useMemo(() => scoped(buildBrokerBook()), [scoped]);
  const open = useMemo(() => openRenewals(book, store)
    .filter((r) => p.scope.has(r.clientId)), [book, store, p.scope]);
  const done = store.outcomes.filter((o) => p.scope.has(o.clientId));
  const sent = store.reminders.filter((x) => p.scope.has(x.clientId));
  const no = (id: string): string =>
    book.policies.find((x) => x.id === id)?.policyNo ?? id;
  const day = (iso: string): string => formatDate(iso, lang);
  const link = (clientId: string, id: string): ReactElement =>
    <a className={s.tap} href={policyHref(clientId, id)}>{no(id)}</a>;
  if (open.length + done.length + sent.length === 0) return null;
  return (
    <Panel title={A.sectionTitle} count={open.length + done.length}
      sub={A.demo}>
      <ul className={s.log} aria-label={A.sectionTitle}>
        {open.map((r) => (
          <li key={r.policyId}>{link(r.clientId, r.policyId)}{": "}
            {whenText(r)}. {RENEWAL_STATE_WORD[r.state]}.</li>))}
        {done.map((o) => (
          <li key={o.policyId}>{link(o.clientId, o.policyId)}{": "}
            {o.outcome === "renewed" ? A.outcomeRenewed(day(o.on))
              : A.outcomeLost(day(o.on), lostReasonWord(o.reason ?? ""))}
            {o.note === "" ? "" : ` ${o.note}`}</li>))}
        {sent.map((x) => (
          <li key={x.id}>{link(x.clientId, x.policyId)}{": "}
            {A.sentLine(day(x.on), CHANNEL_WORD[x.channel])}</li>))}
      </ul>
    </Panel>
  );
}
