import { Money } from "../ui/Money";
import { FilterList, StatusPill, type StatusTone } from "../ui/templates";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { totalsOf, type StatementCheck } from "./model";
import { useChecks } from "./use";
import { DEMO_LINE, HOME_CRUMB, href, MONTH_TEXT } from "./words";

export const statusOf = (c: StatementCheck, signed: boolean)
  : { word: string; tone: StatusTone } => signed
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
    <FilterList title="Insurer statements"
      lede={`${MONTH_TEXT}. ${DEMO_LINE}`} crumbs={[HOME_CRUMB]}
      meta={<span>{`${t.exceptions} lines to look at across ` +
        `${checks.length} statements.`}</span>}
      rows={checks} rowKey={(c) => c.statement.id} summary={[]}
      searchText={(c) => c.insurer.name}
      rowHref={(c) => href("statements", c.statement.id)}
      columns={[
        { key: "i", label: "Insurer", render: (c: StatementCheck) =>
          <span>{c.insurer.name}</span> },
        { key: "d", label: "Received on", render: (c) =>
          formatDate(c.statement.receivedOn, lang) },
        { key: "n", label: "Lines", end: true, render: (c) =>
          String(c.statement.lines.length) },
        { key: "e", label: "Expected", end: true, render: (c) =>
          <Money value={c.expected} size="sm" /> },
        { key: "r", label: "Received", end: true, render: (c) =>
          <Money value={c.received} size="sm" /> },
        { key: "g", label: "Difference", end: true, render: (c) =>
          <Money value={c.difference} size="sm" signed /> },
        { key: "s", label: "Status", render: (c) => {
          const s = statusOf(c, state.brokerComSign[c.statement.id] !==
            undefined);
          return <StatusPill tone={s.tone}>{s.word}</StatusPill>;
        } },
      ]}
      empty="No statements this month." />
  );
}
