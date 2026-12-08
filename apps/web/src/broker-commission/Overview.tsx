import { Money } from "../ui/Money";
import { ReportPage, type Cell } from "../ui/templates";
import { differenceWhy } from "./explain";
import { totalsOf } from "./model";
import { useChecks } from "./use";
import { DEMO_LINE, href, MONTH_TEXT, W } from "./words";

/**
 * Expected against received, per insurer, for the month: what each
 * insurer owes the broker on its policies, what its statement paid,
 * and the difference. A row opens that insurer's statement.
 */
export function Overview() {
  const { checks, state } = useChecks();
  const t = totalsOf(checks);
  const signed = checks.filter((c) =>
    state.brokerComSign[c.statement.id] !== undefined).length;
  const cash = checks.filter((c) =>
    state.brokerComRecv[c.statement.id] !== undefined).length;
  const rows: Cell[][] = checks.map((c) => [c.insurer.name,
    { fils: c.expected }, { fils: c.received },
    { fils: c.difference, signed: true }, c.open]);
  const total: Cell[] = ["All insurers", { fils: t.expected },
    { fils: t.received }, { fils: t.difference, signed: true }, t.open];
  return (
    <ReportPage title={W.overviewTitle} period={MONTH_TEXT}
      figure={{ label: W.receivedThisMonth,
        value: <Money value={t.received} size="lg" tween={false} /> }}
      meta={<span>{`Statements signed off: ${signed} of ` +
        `${checks.length}. Commission received in cash: ${cash} of ` +
        `${checks.length}. Lines still to resolve: ${t.open}.`}</span>}
      columns={[{ label: W.insurer },
        { label: W.expected, end: true, money: true },
        { label: W.received, end: true, money: true },
        { label: W.difference, end: true, money: true },
        { label: W.openLines, end: true }]}
      rows={rows} total={total}
      explain={(r, c) => c !== 3 ? undefined
        : r < checks.length ? differenceWhy(checks[r]!) : undefined}
      rowHref={(r) => href("statements", checks[r]!.statement.id)}
      note={DEMO_LINE} csvName="broker-commission-2026-10"
      crumbs={[]} />
  );
}

