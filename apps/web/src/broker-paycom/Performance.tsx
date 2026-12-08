import { fils } from "@payroll/engine";
import { payeeStatements } from "../broker-commission/model";
import { SLOT_TARGETS } from "../broker-commission/source";
import { useChecks } from "../broker-commission/use";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import { BarChart, ReportPage, type BarDatum, type Cell }
  from "../ui/templates";
import { attainment, MONTH, performance } from "./model";
import { DEMO_LINE, paidNote, splitHref, W } from "./words";

/** "6 this month, 12 this year": words keep the two counts apart. */
const both = (month: number, year: number): string =>
  `${month} this month, ${year} this year`;

/**
 * `#/broker-performance`: per producer and account handler, the premium
 * written this month and this year, the policies sold, the renewals
 * kept and the commission earned and paid, against a target. The
 * principal broker and the sales team manager read it. The commission
 * paid is what HR has added to the pay run.
 */
export function Performance() {
  const { book, checks } = useChecks();
  const { state, data } = useDemo();
  const { lang } = useLocale();
  const payees = payeeStatements(book, checks);
  const paid = state.brokerPayCom.added?.lines ?? [];
  const rows = performance(book, payees, SLOT_TARGETS, paid);
  // "Paid" is a fact only once the October salary file is marked paid;
  // until then the commission is in the pay run, and the column says so.
  const filePaid = state.ledgerLog.some((e) => e.kind === "paid" &&
    e.run === MONTH);
  const paidCell = (r: (typeof rows)[number]): Cell => filePaid
    ? { fils: r.paid } : r.paid > 0n ? W.inRun : W.notInRun;
  const name = (id: string): string => data.employee(id).name[lang];
  const cells: Cell[][] = rows.map((r) => [
    `${name(r.employeeId)}\n${r.role}`,
    { fils: r.premiumMonth },
    `${attainment(r.premiumMonth, r.target.monthPremium)}% of ` +
      `AED ${Number(r.target.monthPremium / 100n).toLocaleString("en-GB")}`,
    { fils: r.premiumYtd },
    both(r.soldMonth, r.soldYtd), both(r.keptMonth, r.keptYtd),
    { fils: r.earned }, paidCell(r)]);
  const sum = (f: (r: (typeof rows)[number]) => bigint): bigint =>
    rows.reduce((n, r) => n + f(r), 0n);
  const month = sum((r) => r.premiumMonth);
  const bars: BarDatum[] = rows.map((r) => ({
    label: name(r.employeeId).split(" ")[0] ?? r.slot,
    value: r.premiumMonth, focus: r.premiumMonth >=
      r.target.monthPremium }));
  return (
    <ReportPage title={W.perfTitle} period={W.perfPeriod}
      figure={{ label: W.perfFigure, value: <Money
        value={fils(month)} size="lg" tween={false} /> }}
      meta={<span>{W.perfInk}</span>} roomy
      columns={[{ label: W.colPerson },
        { label: W.colMonth, end: true, money: true },
        { label: W.colTarget, end: true, money: true },
        { label: W.colYear, end: true, money: true },
        { label: W.colSold, end: true },
        { label: W.colKept, end: true },
        { label: W.colEarned, end: true, money: true },
        { label: W.colPaid, end: true, money: true }]}
      rows={cells}
      total={["All five", { fils: fils(month) }, "",
        { fils: fils(sum((r) => r.premiumYtd)) },
        both(rows.reduce((n, r) => n + r.soldMonth, 0),
          rows.reduce((n, r) => n + r.soldYtd, 0)),
        both(rows.reduce((n, r) => n + r.keptMonth, 0),
          rows.reduce((n, r) => n + r.keptYtd, 0)),
        { fils: fils(sum((r) => r.earned)) },
        filePaid ? { fils: fils(sum((r) => r.paid)) }
          : sum((r) => r.paid) > 0n ? W.inRun : W.notInRun]}
      rowHref={state.role === "gm" ? (i) => splitHref(rows[i]!.slot)
        : undefined}
      chart={<BarChart data={bars} height={220}
        label={W.perfChart} />}
      note={`${W.perfNote} ${paidNote()} ${DEMO_LINE}`}
      csvName="broker-producer-performance-2026-10" crumbs={[]} />
  );
}
