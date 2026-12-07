import { Money } from "../ui/Money";
import { ReportPage, type Cell } from "../ui/templates";
import { fils } from "@payroll/engine";
import { href, DEMO_LINE, W } from "./words";
import { useRemit } from "./use";

/**
 * `#/broker-insurers/overview`: one row per insurer. Collected is the
 * net premium the broker collected for the insurer; the commission it
 * keeps is by the commission terms of the data; net due is what is left
 * for the insurer; still to remit is net due less what was remitted.
 */
export function Overview() {
  const { accounts } = useRemit();
  const sum = (f: (a: (typeof accounts)[number]) => bigint) =>
    fils(accounts.reduce((n, a) => n + f(a), 0n));
  const rows: Cell[][] = accounts.map((a) => [a.insurer.name,
    { fils: a.collected }, { fils: a.kept }, { fils: a.net },
    { fils: a.remitted }, { fils: a.toRemit }]);
  const total: Cell[] = ["All insurers", { fils: sum((a) => a.collected) },
    { fils: sum((a) => a.kept) }, { fils: sum((a) => a.net) },
    { fils: sum((a) => a.remitted) }, { fils: sum((a) => a.toRemit) }];
  return (
    <ReportPage title={W.title} period={W.lede}
      figure={{ label: W.toRemit,
        value: <Money value={sum((a) => a.toRemit)} size="lg"
          tween={false} /> }}
      meta={<span>{`${W.kept}: ${W.keptNote.toLowerCase()}. ` +
        `${W.waiting}: ${accounts.filter((a) => a.waiting > 0n).length}.`}
      </span>}
      columns={[{ label: W.insurer },
        { label: W.collected, end: true, money: true },
        { label: W.kept, end: true, money: true },
        { label: W.net, end: true, money: true },
        { label: W.remitted, end: true, money: true },
        { label: W.toRemit, end: true, money: true }]}
      rows={rows} total={total}
      rowHref={(r) => href("insurer", accounts[r]!.insurer.id)}
      note={DEMO_LINE} csvName="insurer-accounts" crumbs={[]}
      actions={<a href={href("prepare")}>{W.prepare}</a>} />
  );
}
