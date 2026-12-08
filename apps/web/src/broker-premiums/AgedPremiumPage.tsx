import { fils } from "@payroll/engine";
import { Money } from "../ui/Money";
import { ReportPage, type Cell } from "../ui/templates";
import { useLedger } from "../ledger/sources";
import { AGED, agedPremium, bridgeOf, type Aged } from "./aged";
import { AW } from "./aged-words";
import s from "./bkprem.module.css";
import { useBooks } from "./hooks";

const COL: Record<Aged, string> = { current: AW.current, d30: AW.d30,
  d60: AW.d60, d90: AW.d90, over90: AW.over90 };

/**
 * `#/sales/aging` for the broker company: what clients owe on the
 * premium invoices, by how long past their due date. It reads the same
 * invoices as the premium book, so the total is that book's own
 * outstanding. A bridge below names what else account 1310 holds.
 */
export function AgedPremiumPage() {
  const b = useBooks();
  const { ledger } = useLedger();
  const age = agedPremium(b);
  const bridge = bridgeOf(age.total, ledger.journals);
  const name = new Map(b.book.clients.map((c) => [c.id, c.name]));
  const f = (n: bigint): Cell => ({ fils: fils(n) });
  const late = b.pastDue.reduce((n, x) => n + x.owed, 0n);
  const lines: [string, bigint, string | null][] = [
    [AW.outstanding, bridge.outstanding, null],
    [AW.credits, bridge.credits, null],
    [AW.commission, bridge.commission, null],
    [AW.opening, bridge.opening, null],
    ...(bridge.other === 0n ? [] : [[AW.other, bridge.other, null] as
      [string, bigint, string | null]])];
  return (
    <ReportPage framed id="sales-aging-title" title={AW.title}
      period={AW.period}
      figure={{ label: AW.figure, value: <Money value={age.total}
        size="hero" tween={false} /> }}
      columns={[{ label: AW.client },
        ...AGED.map((k) => ({ label: COL[k], end: true, money: true })),
        { label: AW.total, end: true, money: true }]}
      rows={age.rows.map((r) => [name.get(r.clientId) ?? r.clientId,
        ...AGED.map((k) => f(r.by[k])), f(r.total)])}
      total={[AW.all, ...AGED.map((k) => f(age.by[k])), f(age.total)]}
      meta={(
        <span>{`${AW.pastDue}: `}<Money value={fils(late)} size="sm"
          tween={false} />{`, ${b.pastDue.length} ${AW.pastDueCount}. `}
        <a className={s.link} href="#/bkprem/past-due">{AW.pastDueLink}</a>
        </span>)}
      chart={(
        <section aria-labelledby="aged-bridge" className={s.bridge}>
          <h3 id="aged-bridge">{AW.bridgeTitle}</h3>
          <p className={s.note}>{AW.bridgeLede}</p>
          <dl className={s.bridgeList}>
            {lines.map(([k, v]) => (
              <div key={k} className={s.bridgeRow}>
                <dt>{k}</dt>
                <dd><Money value={fils(v)} size="sm" signed
                  tween={false} /></dd>
              </div>))}
            <div className={`${s.bridgeRow} ${s.bridgeSum}`}>
              <dt>{AW.ledger}</dt>
              <dd><Money value={bridge.ledger} size="sm"
                tween={false} /></dd>
            </div>
          </dl>
          <a className={s.link} href="#/ledger/trial">{AW.trial}</a>
        </section>)}
      {...(age.rows.length === 0 ? { empty: { title: AW.none } } : {})}
      note={`${AW.note} ${AW.demo}`} csvName="aged-premium.csv"
      crumbs={[{ label: AW.crumb, href: "#/sales" }]} />
  );
}
