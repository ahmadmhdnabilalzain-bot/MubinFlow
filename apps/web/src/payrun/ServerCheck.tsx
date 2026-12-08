import { fils } from "@payroll/engine";
import { useMemo } from "react";
import { ExplainLink, type Explanation, money, count }
  from "../components/explain";
import { useRunDetail } from "../demo/useRunDetail";
import { useDemo } from "../demo/state";
import { beforeCommission, BEFORE_COMMISSION, COMMISSION_LEFT_OUT }
  from "../broker-paycom/server";
import { serverparity as arWords } from "../i18n/ar/serverparity";
import { serverparity as enWords } from "../i18n/en/serverparity";
import { useLocale } from "../i18n/LocaleProvider";
import { Avatar } from "../ui/Avatar";
import { Money } from "../ui/Money";
import { compareRuns, serverRun, type Parity } from "./serverResult";
import s from "./ServerCheck.module.css";
import { Card } from "../ui/kit";

const WORDS = { en: enWords, ar: arWords } as const;

/**
 * "Computed from stored records": the pay run's net, worked out again
 * by the server's own computation from the stored records (the same
 * records and the same function the API's createPayRun uses), against
 * what this screen shows. Agreement says so with the net; any
 * difference is listed person by person. The IT manager sees no pay,
 * so for that role nothing is drawn. Amounts go through <Money/>, so
 * "Hide amounts" masks them.
 */
export function ServerCheck() {
  const { state } = useDemo();
  if (state.role === "it") return null;
  return <Check />;
}

function Check() {
  const { lang } = useLocale();
  const w = WORDS[lang];
  const d = useRunDetail();
  const server = useMemo(() => serverRun(), []);
  // The server works the pay out from the records; commission added to
  // the run (broker-paycom) is not a record it has, so the comparison
  // is made without it, and the working says so.
  const { state } = useDemo();
  const added = state.brokerPayCom?.added ?? null;
  const before = useMemo(() => beforeCommission(d, added), [d, added]);
  const parity = useMemo((): Parity => compareRuns(before, server),
    [before, server]);
  const explanation = useMemo((): Explanation => {
    const n = parity.checked;
    const diff = parity.netDelta;
    return { id: "run:server-check", title: w.expTitle,
      subject: w.expSubject,
      summary: parity.agrees ? w.expSummaryOk : w.expSummaryDiff,
      result: { label: w.expResult, value: money(server.net) },
      inputs: [
        { label: w.inServer, value: money(server.net), from: w.fromServer },
        { label: w.inScreen, value: money(before.net),
          from: w.fromScreen },
        { label: w.inPeople, value: count(n,
          w.inPeopleWords.replace("{count}", String(n))),
        from: w.fromBoth }],
      rules: [{ text: w.rule, status: "convention", statusLabel: null,
        citation: null }],
      steps: [
        { text: w.stepServer, value: money(server.net) },
        { text: w.stepScreen, value: money(before.net) },
        { text: w.stepDiff, value: money(fils(diff)) }],
      notComputed: [w.notComputed, ...(added === null ? []
        : [COMMISSION_LEFT_OUT])], scope: w.scope };
  }, [parity, server, before, added, w]);
  const abs = (x: bigint) => fils(x < 0n ? -x : x);
  return (
    <aside className={s.check} data-testid="server-check"
      data-agrees={parity.agrees ? "yes" : "no"}
      aria-label={w.label}>
      <Card pad="none" container className={s.check}>
        <span className={s.label}>{w.label}</span>
        <span className={s.line}>
          {parity.agrees
            ? <>{w.matches} <Money value={server.net} size="sm" /></>
            : <>{w.differs} <Money value={abs(parity.netDelta)}
              size="sm" /></>}
        </span>
        <span>{w.checked.replace("{count}", String(parity.checked))}</span>
        {added !== null && (
          <span data-testid="server-check-before">{BEFORE_COMMISSION}</span>)}
        <ExplainLink explanation={explanation}>
          {w.explainLink}
        </ExplainLink>
        {parity.deltas.length > 0 && (
          <>
            <span>{w.someDiffer.replace("{count}",
              String(parity.deltas.length))}</span>
            <ul className={s.list} aria-label={w.deltaTitle}>
              {parity.deltas.map((x) => (
                <li key={x.id} className={s.row}>
                  <span className={s.person}>
                    <Avatar id={x.id} name={x.name} size={32} />
                    {x.name}
                  </span>
                  <span>{w.deltaScreen} <Money value={x.web} size="sm" />
                  </span>
                  <span>{w.deltaServer} {x.server === null ? w.missing
                    : <Money value={x.server} size="sm" />}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </aside>
  );
}
