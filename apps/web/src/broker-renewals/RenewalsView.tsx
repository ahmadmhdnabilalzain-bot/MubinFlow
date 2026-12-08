import { PropertyRenewals } from "../broker-property/Panels";
import { useBook } from "../broker-book/hook";
import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { buildBrokerBook } from "./source";
import { Card } from "../ui/kit";
import { RowLink } from "../ui/RowLink";
import { Money } from "../ui/Money";
import { PageHead, StatusPill } from "../ui/templates";
import { clientHref } from "./routes";
import { openRenewals, countRows } from "./count";
import { policyHref, RenewalActions } from "./RenewalActions";
import { ReminderLog } from "./ReminderLog";
import { RenewalViews } from "./RenewalViews";
import {
  CHANNEL_WORD, dayText, GROUP_LEDE, GROUP_WORD, NEXT_WORD, PAGE_LEDE,
  RENEWAL_STATE_WORD, STATE_TONE, STATE_WORD, W, whenText,
} from "./words";
import {
  groupTotals, GROUP_ORDER, type RenewalGroup, type RenewalRow,
} from "./schedule";
import s from "./renewals.module.css";

/**
 * `#/broker/renewals`: policies ending in the next 90 days, grouped by
 * 45, 30 and 15 days to go, and the lapse list. Read-only: the
 * reminders are simulated and nothing is sent. The row opens the
 * client; its buttons open the client and policy, log a reminder, start
 * the renewal quotation, or close the renewal as renewed or lost (the
 * one renewal store, so every count moves). Demo data only.
 */
export function RenewalsView() {
  const { scoped, mine, book: bookOf } = useBook();
  const book = useMemo(() => scoped(buildBrokerBook()), [scoped]);
  const { state } = useDemo();
  const store = state.brokerRenewal;
  const rows = useMemo(() => openRenewals(book, store), [book, store]);
  const totals = groupTotals(rows);
  const done = countRows(rows, mine(store.outcomes));
  return (
    <div className={s.page}>
      <PageHead title={W.title}
        lede={PAGE_LEDE} meta={<RenewalViews at="desk" />} />
      <section className={s.totals} aria-label={W.byGroup}>
        {totals.map((t) => (
          <Card key={t.group} as="div" pad="md" informational>
            <p className={s.figLabel}>{GROUP_WORD[t.group]}</p>
            <p className={s.figCount}>{t.count}</p>
            <Money value={t.premiumFils} size="sm" />
          </Card>
        ))}
      </section>
      {done.renewed + done.lost === 0 ? null : (
        <p className={s.none}>{W.closedLine(done.renewed, done.lost)}</p>
      )}
      <PropertyRenewals inBook={(id) => bookOf.client(id)} />
      {GROUP_ORDER.map((g) => (
        <Group key={g} group={g} canAct={state.readOnly !== true}
          rows={rows.filter((r) => r.group === g)} />
      ))}
    </div>
  );
}

function Group(p: { group: RenewalGroup; canAct: boolean;
  rows: readonly RenewalRow[] }) {
  const id = `renewals-${p.group}`;
  return (
    <section className={s.group} aria-labelledby={id}>
      <h2 id={id} className={s.groupHead}>{GROUP_WORD[p.group]}</h2>
      <p className={s.groupLede}>{GROUP_LEDE[p.group]}</p>
      {p.rows.length === 0 ? (
        <p className={s.none}>{W.noneInGroup}</p>
      ) : (
        <ul className={s.list}>
          {p.rows.map((r) => <li key={r.policyId}>
            <Renewal r={r} canAct={p.canAct} /></li>)}
        </ul>
      )}
    </section>
  );
}

function Renewal({ r, canAct }: { r: RenewalRow; canAct: boolean }) {
  return (
    <RowLink href={clientHref(r.clientId)} nested className={s.row}
      label={`${r.clientName}, ${r.policyNo}`}>
      <div className={s.head}>
        <span className={s.name}>{r.clientName}</span>
        <Money value={r.totalFils} size="sm" />
      </div>
      <p className={s.meta}>
        <a className={s.tap}
          href={policyHref(r.clientId, r.policyId)}>{r.policyNo}</a>
        {" · "}{r.planName} · {r.insurerName}
      </p>
      <p className={s.when}>{whenText(r)}</p>
      <p className={s.meta}>
        State: {RENEWAL_STATE_WORD[r.state]}
      </p>
      <p className={s.meta}>
        {NEXT_WORD[r.state]}
      </p>
      {r.line === "motor" && r.registrationDue !== null ? (
        <p className={s.meta}>
          {W.vehicleDue(dayText(r.registrationDue))}
        </p>
      ) : null}
      <p className={s.meta}>
        {W.remindersBy} {CHANNEL_WORD[r.channel]}
      </p>
      <ol className={s.steps} aria-label={W.reminderLog}>
        {r.reminders.map((st) => (
          <li key={st.id}>
            <span>{W.daysBefore(st.daysBefore, dayText(st.onDate))}</span>
            {" "}
            <StatusPill tone={STATE_TONE[st.state]}>
              {STATE_WORD[st.state]}
            </StatusPill>
          </li>
        ))}
      </ol>
      <ReminderLog policyId={r.policyId} />
      <RenewalActions row={r} canAct={canAct} />
    </RowLink>
  );
}
