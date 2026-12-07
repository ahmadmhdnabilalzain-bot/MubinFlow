import { Money } from "../ui/Money";
import { KeyValues, ReportPage, type Cell } from "../ui/templates";
import s from "./broker-commission.module.css";
import { accountName, BROKER_ACCOUNTS } from "./chart";
import { vatWhy } from "./explain";
import { brokerageInvoices, incomeSummary, monthJournal, payeeStatements }
  from "./model";
import { useChecks } from "./use";
import { DEMO_LINE, MONTH_TEXT } from "./words";

/**
 * `#/broker-commissions/vat`: brokerage income of the month, the 5% VAT
 * on it, the broker's invoices to insurers and the journal they make in
 * the broker's own chart of accounts. Nothing here is a VAT return.
 */
export function Vat() {
  const { book, checks } = useChecks();
  const invoices = brokerageInvoices(checks);
  const inc = incomeSummary(book, checks);
  const journal = monthJournal(checks, payeeStatements(book, checks));
  const rows: Cell[][] = invoices.map((i) => [i.no, i.insurer.name,
    { fils: i.net }, { fils: i.vat }, { fils: i.total }]);
  return (
    <ReportPage title="Brokerage income and VAT" period={MONTH_TEXT}
      figure={{ label: "VAT on brokerage income",
        value: <Money value={inc.vat} size="lg" tween={false} /> }}
      columns={[{ label: "Invoice" }, { label: "Insurer" },
        { label: "Commission", end: true, money: true },
        { label: "VAT at 5%", end: true, money: true },
        { label: "Invoice total", end: true, money: true }]}
      rows={rows}
      total={["All invoices", "", { fils: inc.commissionNet },
        { fils: inc.commissionVat }, { fils: inc.commissionNet +
          inc.commissionVat } as Cell]}
      explain={(r, c) => c === 3 && r < invoices.length
        ? vatWhy(invoices[r]!) : undefined}
      chart={(
        <div>
          <KeyValues items={[
            { label: "Commission earned, net of VAT", value: <Money
              value={inc.commissionNet} size="sm" /> },
            { label: "Broker fees charged to clients, net of VAT",
              value: <Money value={inc.feeNet} size="sm" /> },
            { label: "Brokerage income, net", value: <Money value={inc.net}
              size="sm" /> },
            { label: "VAT at 5% on that income", value: <Money
              value={inc.vat} size="sm" /> },
            { label: "Income with VAT", value: <Money value={inc.total}
              size="sm" /> }]} />
          <h3>Journal for the month</h3>
          <ul className={s.list}>
            {journal.map((l, i) => (
              <li key={`${l.entry}:${l.account}:${String(i)}`}
                className={s.item}>
                <span>{`${l.entry}: ${l.account} ${accountName(
                  l.account)}`}</span>
                <span className={s.figures}>
                  {l.debit > 0n ? <span>Debit <Money value={l.debit}
                    size="sm" /></span> : null}
                  {l.credit > 0n ? <span>Credit <Money value={l.credit}
                    size="sm" /></span> : null}
                </span>
              </li>))}
          </ul>
          <h3>The broker's chart of accounts</h3>
          <ul className={s.list}>
            {BROKER_ACCOUNTS.map((a) => (
              <li key={a.code} className={s.item}>
                <span>{`${a.code} ${a.name}`}</span><p>{a.note}</p>
              </li>))}
          </ul>
        </div>)}
      note={`${DEMO_LINE} Broker fees are the fee invoices issued to ` +
        "clients this month. This is a record of the broker's own " +
        "invoices, not a VAT return."}
      csvName="broker-brokerage-income-2026-10" crumbs={[]} />
  );
}
