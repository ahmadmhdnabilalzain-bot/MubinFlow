import { Explainable } from "../components/explain/Explain";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { KeyValues, RecordTabs, StatusPill } from "../ui/templates";
import { Outside } from "../pay/parts";
import s from "./broker-commission.module.css";
import { signRule } from "./access";
import { linesNeedStep } from "./counts";
import { differenceWhy } from "./explain";
import {
  EXCEPTION_WORD, LINE_WORD, lineCount, RESOLUTION_ACTION, RESOLUTION_WORD,
  rateText, type BrokerException, type CheckLine, type StatementCheck,
} from "./model";
import { stepPlan } from "./steps";
import { statusOf } from "./Statements";
import { lineState, STATE_WORD } from "./waiting";
import { useChecks, useSteps } from "./use";
import { DEMO_LINE, HOME_CRUMB, href, MONTH_TEXT, W } from "./words";

function Exception(p: { c: StatementCheck; e: BrokerException }) {
  const st = useSteps();
  const { c, e } = p;
  const done = e.resolution;
  const locked = st.signed(c);
  const plan = stepPlan(e);
  return (
    <li className={s.item}>
      <h3>{e.title}</h3>
      <p>{EXCEPTION_WORD[e.kind]}. {e.why}</p>
      {done === null && <p className={s.why}>{plan.why}</p>}
      <div className={s.figures}>
        <span>{W.expected} <Money value={e.expected} size="sm" /></span>
        <span>{W.onStatement} <Money value={e.received} size="sm" /></span>
        <span>{W.difference} <Money value={e.difference} size="sm" signed />
        </span>
      </div>
      <p className={s.draft}>{`Draft to the insurer (Demo, not sent): ` +
        e.draft}</p>
      {done !== null ? (
        <div className={s.actions}>
          <StatusPill tone="done">{RESOLUTION_WORD[done.kind]}</StatusPill>
          {st.can && !locked && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => st.unresolve(c, e)}>{W.undo}</button>)}
        </div>
      ) : st.can && !locked ? (
        <div className={s.actions}>
          {plan.steps.map((k) => (
            <button key={k} type="button" className={`${b.btn} ${
              b.secondary}`} onClick={() => st.resolve(c, e, k)}>
              {RESOLUTION_ACTION[k]}</button>))}
        </div>
      ) : null}
    </li>
  );
}

function LineRow(p: { l: CheckLine; c: StatementCheck }) {
  const { l, c } = p;
  const { state } = useDemo();
  const word = STATE_WORD[lineState(c, l.exceptionId, state.brokerComRes,
    state.brokerComSign[c.statement.id] !== undefined,
    state.brokerComRecv[c.statement.id] !== undefined)];
  return (
    <li className={s.item}>
      <h3>{l.policyNo}</h3>
      <p>{LINE_WORD[l.kind]}. {word}. {l.status === "matched" ? W.matched
        : EXCEPTION_WORD[l.status]}.</p>
      <div className={s.figures}>
        <span>{W.expected} {l.expected === null ? "none"
          : <Money value={l.expected} size="sm" />}</span>
        <span>{W.received} {l.received === null ? W.notOnStatement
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
  const gotBy = state.brokerComRecv[c.statement.id];
  const status = statusOf(c, signedBy !== undefined, gotBy !== undefined);
  const next = gotBy !== undefined
    ? `Commission marked as received on ${formatDate(gotBy.on, lang)}.`
    : signedBy !== undefined
      ? `Signed off on ${formatDate(signedBy.on, lang)}. Next: mark the ` +
        "commission as received when the money arrives."
      : c.open > 0 ? linesNeedStep(c.open)
        : "Every line is resolved. It can be signed off.";
  const rule = signRule(state, c.signable, c.open);
  return (
    <RecordTabs title={c.insurer.name}
      lede={`${MONTH_TEXT} commission statement. ${DEMO_LINE}`}
      crumbs={[HOME_CRUMB, { label: W.statementsTitle,
        href: href("statements") }]}
      status={status} next={next}
      stats={[
        { label: W.expected, value: <Money value={c.expected} size="md" /> },
        { label: W.received, value: <Money value={c.received}
          size="md" /> },
        { label: W.difference, value: <Explainable
          explanation={differenceWhy(c)}><Money value={c.difference}
            size="md" signed /></Explainable> }]}
      actions={signedBy !== undefined && st.can ? gotBy !== undefined ? (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => st.unreceive(c)}>{W.takeBackReceived}</button>
      ) : (
        <>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => st.receive(c)}>{W.markReceived}</button>
          {st.canSign && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => st.unsign(c)}>{W.takeBack}</button>)}
        </>
      ) : (
        <>
          {rule.show && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={!rule.enabled} aria-describedby="sign-reason"
              onClick={() => st.sign(c)}>{W.signOff}</button>)}
          {rule.reason !== null && (
            <span id="sign-reason" className={s.hint}>{rule.reason}</span>)}
        </>)}
      tabs={[
        { id: "resolve", label: W.toResolve, count: c.exceptions.length,
          render: () => c.exceptions.length === 0
            ? <p>{W.allMatch}</p>
            : <ul className={s.list}>{c.exceptions.map((e) =>
              <Exception key={e.id} c={c} e={e} />)}</ul> },
        { id: "lines", label: W.allLines, count: lineCount(c),
          render: () => <ul className={s.list}>{c.lines.map((l) =>
            <LineRow key={l.key} l={l} c={c} />)}</ul> },
        { id: "about", label: W.about, render: () => (
          <KeyValues items={[
            { label: W.insurer, value: c.insurer.name },
            { label: W.statement,
              value: `${c.insurer.name}, ${MONTH_TEXT}` },
            { label: W.receivedOn, value: formatDate(
              c.statement.receivedOn, lang) },
            { label: W.matchedLines, value: String(c.result.counts
              .matched) }]} />) }]} />
  );
}
