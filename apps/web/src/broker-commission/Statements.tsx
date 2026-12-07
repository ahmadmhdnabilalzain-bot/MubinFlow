import { Money } from "../ui/Money";
import { FilterList, StatusPill, type StatusTone } from "../ui/templates";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { PhoneLabel } from "../broker-shell/PhoneLabel";
import { linesToLookAt } from "./counts";
import { lineCount, totalsOf, type StatementCheck } from "./model";
import { useChecks } from "./use";
import { DEMO_LINE, HOME_CRUMB, href, MONTH_TEXT, W } from "./words";

export const statusOf = (c: StatementCheck, signed: boolean,
  received = false): { word: string; tone: StatusTone } => received
  ? { word: "Received", tone: "done" } : signed
  ? { word: "Signed off", tone: "done" }
  : c.exceptions.length === 0 ? { word: "Ready to sign off", tone: "ok" }
    : c.open === 0 ? { word: "Ready to sign off", tone: "ok" }
      : { word: `${c.open} to resolve`, tone: "warn" };

/** `#/broker-commissions/statements`: one row per insurer statement. */
export function Statements() {
  const { checks, state } = useChecks();
  const { lang } = useLocale();
  const t = totalsOf(checks);
  return (
    <FilterList title={W.statementsTitle}
      lede={`${MONTH_TEXT}. ${DEMO_LINE}`} crumbs={[HOME_CRUMB]}
      meta={<span>{linesToLookAt(t.exceptions, checks.length)}</span>}
      rows={checks} rowKey={(c) => c.statement.id} summary={[]}
      searchText={(c) => c.insurer.name}
      rowHref={(c) => href("statements", c.statement.id)}
      columns={[
        { key: "i", label: W.insurer, render: (c: StatementCheck) =>
          <span>{c.insurer.name}</span> },
        { key: "d", label: W.receivedOn, render: (c) =>
          formatDate(c.statement.receivedOn, lang) },
        { key: "n", label: W.lines, end: true, render: (c) =>
          String(lineCount(c)) },
        { key: "e", label: W.expected, end: true, render: (c) =>
          <PhoneLabel label={W.expected}>
            <Money value={c.expected} size="sm" /></PhoneLabel> },
        { key: "r", label: W.received, end: true, render: (c) =>
          <PhoneLabel label={W.received}>
            <Money value={c.received} size="sm" /></PhoneLabel> },
        { key: "g", label: W.difference, end: true, render: (c) =>
          <PhoneLabel label={W.difference}>
            <Money value={c.difference} size="sm" signed /></PhoneLabel> },
        { key: "s", label: W.status, render: (c) => {
          const s = statusOf(c, state.brokerComSign[c.statement.id] !==
            undefined, state.brokerComRecv[c.statement.id] !== undefined);
          return <StatusPill tone={s.tone}>{s.word}</StatusPill>;
        } },
      ]}
      empty="No statements this month." />
  );
}
