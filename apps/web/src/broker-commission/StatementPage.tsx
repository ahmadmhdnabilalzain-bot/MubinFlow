import { Explainable } from "../components/explain/Explain";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { KeyValues, RecordTabs, StatusPill } from "../ui/templates";
import { Outside } from "../pay/parts";
import s from "./broker-commission.module.css";
import { differenceWhy } from "./explain";
import {
  EXCEPTION_WORD, LINE_WORD, RESOLUTION_ACTION, RESOLUTION_WORD, rateText,
  type BrokerException, type CheckLine, type ResolutionKind,
  type StatementCheck,
} from "./model";
import { statusOf } from "./Statements";
import { useChecks, useSteps } from "./use";
import { DEMO_LINE, HOME_CRUMB, href, MONTH_TEXT } from "./words";

const STEPS: readonly ResolutionKind[] = ["chase", "dispute", "accept",
  "hold"];

function Exception(p: { c: StatementCheck; e: BrokerException }) {
  const st = useSteps();
  const { c, e } = p;
  const done = e.resolution;
  const locked = st.signed(c);
  return (
    <li className={s.item}>
      <h3>{e.title}</h3>
      <p>{EXCEPTION_WORD[e.kind]}. {e.why}</p>
      <div className={s.figures}>
        <span>Expected <Money value={e.expected} size="sm" /></span>
        <span>On the statement <Money value={e.received} size="sm" /></span>
        <span>Difference <Money value={e.difference} size="sm" signed />
        </span>
      </div>
      <p className={s.draft}>{`Draft to the insurer (Demo, not sent): ` +
        e.draft}</p>
      {done !== null ? (
        <div className={s.actions}>
          <StatusPill tone="done">{RESOLUTION_WORD[done.kind]}</StatusPill>
          {st.can && !locked && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => st.unresolve(c, e)}>Undo</button>)}
        </div>
      ) : st.can && !locked ? (
        <div className={s.actions}>
          {[e.proposed, ...STEPS.filter((k) => k !== e.proposed)].map(
            (k) => (
              <button key={k} type="button" className={`${b.btn} ${
                b.secondary}`} onClick={() => st.resolve(c, e, k)}>
                {RESOLUTION_ACTION[k]}</button>))}
        </div>
      ) : null}
    </li>
  );
}

function LineRow(p: { l: CheckLine }) {
  const { l } = p;
  return (
    <li className={s.item}>
      <h3>{l.policyNo}</h3>
      <p>{LINE_WORD[l.kind]}. {l.status === "matched" ? "Matched"
        : EXCEPTION_WORD[l.status]}.</p>
      <div className={s.figures}>
        <span>Expected {l.expected === null ? "none"
          : <Money value={l.expected} size="sm" />}</span>
        <span>Received {l.received === null ? "not on the statement"
          : <Money value={l.received} size="sm" />}</span>
        {l.rateExpected !== null && l.rateReceived !== null &&
          l.rateExpected !== l.rateReceived && (
          <span>{`Rate ${rateText(l.rateReceived)} against ` +
            rateText(l.rateExpected)}</span>)}
      </div>
    </li>
  );
}

/** `#/broker-commissions/statements/<id>`: one insurer's statement. */
export function StatementPage(p: { id: string }) {
  const { checks, state } = useChecks();
  const { lang } = useLocale();
  const st = useSteps();
  const c = checks.find((x) => x.statement.id === p.id);
  if (c === undefined) return <Outside />;
  const signedBy = state.brokerComSign[c.statement.id];
  const status = statusOf(c, signedBy !== undefined);
  const next = signedBy !== undefined
    ? `Signed off on ${formatDate(signedBy.on, lang)}.`
    : c.open > 0 ? `${c.open} lines need a step before sign-off.`
      : "Every line is resolved. It can be signed off.";
  return (
    <RecordTabs title={c.insurer.name}
      lede={`${MONTH_TEXT} commission statement. ${DEMO_LINE}`}
      crumbs={[HOME_CRUMB, { label: "Insurer statements",
        href: href("statements") }]}
      status={status} next={next}
      stats={[
        { label: "Expected", value: <Money value={c.expected} size="md" /> },
        { label: "Received", value: <Money value={c.received}
          size="md" /> },
        { label: "Difference", value: <Explainable
          explanation={differenceWhy(c)}><Money value={c.difference}
            size="md" signed /></Explainable> }]}
      actions={st.canSign ? signedBy !== undefined ? (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => st.unsign(c)}>Take back the sign-off</button>
      ) : (
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={!c.signable} onClick={() => st.sign(c)}>
          Sign off</button>) : undefined}
      tabs={[
        { id: "resolve", label: "To resolve", count: c.exceptions.length,
          render: () => c.exceptions.length === 0
            ? <p>Every line matches what we expected.</p>
            : <ul className={s.list}>{c.exceptions.map((e) =>
              <Exception key={e.id} c={c} e={e} />)}</ul> },
        { id: "lines", label: "All lines", count: c.lines.length,
          render: () => <ul className={s.list}>{c.lines.map((l) =>
            <LineRow key={l.key} l={l} />)}</ul> },
        { id: "about", label: "About", render: () => (
          <KeyValues items={[
            { label: "Insurer", value: c.insurer.name },
            { label: "Statement", value: c.statement.id },
            { label: "Received on", value: formatDate(
              c.statement.receivedOn, lang) },
            { label: "Matched lines", value: String(c.result.counts
              .matched) }]} />) }]} />
  );
}
