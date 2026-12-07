import { Money } from "../ui/Money";
import { ReportPage, type Cell } from "../ui/templates";
import { differenceWhy } from "./explain";
import { totalsOf } from "./model";
import { useChecks } from "./use";
import { DEMO_LINE, href, MONTH_TEXT } from "./words";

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
  const rows: Cell[][] = checks.map((c) => [c.insurer.name,
    { fils: c.expected }, { fils: c.received },
    { fils: c.difference, signed: true }, c.open]);
  const total: Cell[] = ["All insurers", { fils: t.expected },
    { fils: t.received }, { fils: t.difference, signed: true }, t.open];
  return (
    <ReportPage title="Commission from insurers" period={MONTH_TEXT}
      figure={{ label: "Commission received this month",
        value: <Money value={t.received} size="lg" tween={false} /> }}
      meta={<span>{`Statements signed off: ${signed} of ` +
        `${checks.length}. Lines still to resolve: ${t.open}.`}</span>}
      columns={[{ label: "Insurer" },
        { label: "Expected", end: true, money: true },
        { label: "Received", end: true, money: true },
        { label: "Difference", end: true, money: true },
        { label: "Open lines", end: true }]}
      rows={rows} total={total}
      explain={(r, c) => c !== 3 ? undefined
        : r < checks.length ? differenceWhy(checks[r]!) : undefined}
      rowHref={(r) => href("statements", checks[r]!.statement.id)}
      note={DEMO_LINE} csvName="broker-commission-2026-10"
      crumbs={[]} />
  );
}

