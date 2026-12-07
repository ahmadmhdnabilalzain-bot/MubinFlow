import { useMemo, useState } from "react";
import { Card, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit";
import { Face, Figures, Page, Panel } from "../crm/bits";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { Crm } from "../crm/useCrm";
import { countRows, openRenewals } from "./count";
import { clientHref } from "./routes";
import { policyHref, RenewalActions } from "./RenewalActions";
import { ReminderLog } from "./ReminderLog";
import type { RenewalGroup, RenewalRow } from "./schedule";
import { buildBrokerBook } from "./source";
import { lostReasonWord } from "./state";
import { GROUP_WORD, RENEWAL_STATE_WORD, whenText } from "./words";
import { A } from "./words-actions";
import s from "../crm/crm-renewals.module.css";

/**
 * `#/crm/renewals` in the broker company: the SAME renewals as Home
 * and `#/broker/renewals` (one store, one count), listed with the same
 * row actions. Marking a renewal here moves every count; a closed
 * renewal moves to the list below, with its reason when it was lost.
 */
type Filter = "all" | RenewalGroup;
const FILTERS: readonly Filter[] = ["all", "lapsed", "d15", "d30", "d45",
  "later"];
const FILTER_WORD: Record<Filter, string> = { all: "All open",
  lapsed: GROUP_WORD.lapsed, d15: GROUP_WORD.d15, d30: GROUP_WORD.d30,
  d45: GROUP_WORD.d45, later: GROUP_WORD.later };

const TONE: Record<RenewalGroup, KitTone> = { lapsed: "critical",
  d15: "attention", d30: "info", d45: "info", later: "neutral" };

export function BrokerRenewalList(p: { crm: Crm }) {
  const { crm } = p;
  const { say, canWork } = crm;
  const { state } = useDemo();
  const { lang } = useLocale();
  const store = state.brokerRenewal;
  const book = useMemo(() => buildBrokerBook(), []);
  const rows = useMemo(() => openRenewals(book, store), [book, store]);
  const n = countRows(rows, store.outcomes);
  const [win, setWin] = useState<Filter>("all");
  const shown = rows.filter((r) => win === "all" || r.group === win);
  const named = (id: string): string =>
    book.clients.find((c) => c.id === id)?.name ?? id;
  return (
    <Page title={say("ren.title")}>
      <p className={s.muted}>{A.demo}. The same renewals as Home and the
        Renewals page.</p>
      <Figures items={[
        { key: "open", label: "Due or lapsed", value: n.open },
        { key: "lapsed", label: GROUP_WORD.lapsed, value: n.lapsed },
        { key: "d15", label: "Within 15 days", value: n.within15 },
        { key: "d30", label: "Within 30 days", value: n.within30 },
        { key: "d45", label: "Within 45 days", value: n.within45 },
      ]} />
      <div className={s.filters}>
        <label className={s.field}>{say("ren.f.window")}
          <select value={win}
            onChange={(e) => setWin(e.target.value as Filter)}>
            {FILTERS.map((f) => <option key={f} value={f}>
              {FILTER_WORD[f]}</option>)}</select></label>
      </div>
      {!canWork && <p className={s.muted}>{say("ren.read")}</p>}
      {shown.length === 0
        ? <p className={s.muted}>{say("ren.empty.filter")}</p>
        : <Card as="section" pad="none" ariaLabel={say("ren.title")}>
          <ul className={s.list}>{shown.map((r) => (
            <Row key={r.policyId} r={r} canWork={canWork} />))}</ul>
        </Card>}
      {store.outcomes.length > 0 && (
        <Panel title={A.closedTitle} count={store.outcomes.length}>
          <ul className={s.list}>{store.outcomes.map((o) => (
            <li key={o.policyId} className={s.row}>
              <a className={s.name} href={clientHref(o.clientId)}>
                {named(o.clientId)}</a>
              <p className={s.muted}>{o.outcome === "renewed"
                ? A.outcomeRenewed(formatDate(o.on, lang))
                : A.outcomeLost(formatDate(o.on, lang),
                  lostReasonWord(o.reason ?? ""))}
              {o.note === "" ? "" : ` ${o.note}`}</p>
            </li>))}</ul>
        </Panel>)}
    </Page>
  );
}

function Row(p: { r: RenewalRow; canWork: boolean }) {
  const { r } = p;
  return (
    <li className={s.row}>
      <div className={s.head}>
        <Face id={r.producer} name={r.clientName} />
        <a className={s.name} href={clientHref(r.clientId)}>
          {r.clientName}</a>
        <StatusChip tone={TONE[r.group]}>{GROUP_WORD[r.group]}</StatusChip>
      </div>
      <dl className={s.facts}>
        <div><dt>Policy</dt><dd>
          <a href={policyHref(r.clientId, r.policyId)}>{r.policyNo}</a>
          {" · "}{r.planName}</dd></div>
        <div><dt>Insurer</dt><dd>{r.insurerName}</dd></div>
        <div><dt>Ends</dt><dd>{whenText(r)}</dd></div>
        <div><dt>Renewal</dt><dd>{RENEWAL_STATE_WORD[r.state]}</dd></div>
      </dl>
      <ReminderLog policyId={r.policyId} />
      <RenewalActions row={r} canAct={p.canWork} />
    </li>
  );
}
