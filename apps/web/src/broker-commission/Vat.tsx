import { Money } from "../ui/Money";
import { KeyValues, ReportPage, type Cell } from "../ui/templates";
import s from "./broker-commission.module.css";
import { accountName, BROKER_ACCOUNTS } from "./chart";
import { vatWhy } from "./explain";
import { brokerageInvoices, incomeSummary, monthJournal, payeeStatements }
  from "./model";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { useChecks } from "./use";
import { DEMO_LINE, MONTH_TEXT, W } from "./words";

/**
 * `#/broker-commissions/vat`: brokerage income of the month, the 5% VAT
 * on it, the broker's invoices to insurers and the journal they make in
 * the broker's own chart of accounts. Nothing here is a VAT return.
 */
export function Vat() {
  const { book, checks } = useChecks();
  const { lang } = useLocale();
  const invoices = brokerageInvoices(checks);
  const inc = incomeSummary(book, checks);
  const journal = monthJournal(checks, payeeStatements(book, checks),
    inc.feeInvoices);
  const rows: Cell[][] = invoices.map((i) => [i.no, i.insurer.name,
    { fils: i.net }, { fils: i.vat }, { fils: i.total }]);
  return (
    <ReportPage title={W.vatTitle} period={MONTH_TEXT}
      figure={{ label: W.vatOn,
        value: <Money value={inc.vat} size="lg" tween={false} /> }}
      columns={[{ label: W.invoice }, { label: W.insurer },
        { label: W.commission, end: true, money: true },
        { label: "VAT at 5%", end: true, money: true },
        { label: W.invoiceTotal, end: true, money: true }]}
      rows={rows}
      total={["All invoices", "", { fils: inc.commissionNet },
        { fils: inc.commissionVat }, { fils: inc.commissionNet +
          inc.commissionVat } as Cell]}
      explain={(r, c) => c === 3 && r < invoices.length
        ? vatWhy(invoices[r]!) : undefined}
      chart={(
        <div>
          <KeyValues items={[
            { label: W.commissionNet, value: <Money
              value={inc.commissionNet} size="sm" /> },
            { label: W.feeNet,
              value: <Money value={inc.feeNet} size="sm" /> },
            { label: W.incomeNet, value: <Money value={inc.net}
              size="sm" /> },
            { label: W.vatAt5, value: <Money
              value={inc.vat} size="sm" /> },
            { label: W.incomeWithVat, value: <Money value={inc.total}
              size="sm" /> }]} />
          {inc.feeInvoices.length > 0 && (
            <>
              <h3>{W.feeInvoicesHead}</h3>
              <ul className={s.list}>
                {inc.feeInvoices.map((f) => (
                  <li key={f.id} className={s.item}>
                    <a href={`#/bkprem/invoice/${encodeURIComponent(
                      f.id)}`}>{`${f.invoiceNo}, ${formatDate(
                      f.issuedOn, lang)}`}</a>
                    <span className={s.figures}>
                      <span>{W.commission} <Money value={f.netFils}
                        size="sm" /></span>
                      <span>{`VAT at 5%`} <Money value={f.vatFils}
                        size="sm" /></span>
                    </span>
                  </li>))}
              </ul>
            </>)}
          <h3>{W.journalHead}</h3>
          <p>{W.journalLede} <a href="#/ledger/journals">{
            W.journalLink}</a></p>
          <ul className={s.list}>
            {journal.map((l, i) => (
              <li key={`${l.entry}:${l.account}:${String(i)}`}
                className={s.item}>
                <span>{`${l.entry}: ${l.account} ${accountName(
                  l.account)}`}</span>
                <span className={s.figures}>
                  {l.debit > 0n ? <span>{W.debit} <Money value={l.debit}
                    size="sm" /></span> : null}
                  {l.credit > 0n ? <span>{W.credit} <Money value={l.credit}
                    size="sm" /></span> : null}
                </span>
              </li>))}
          </ul>
          <h3>{W.chartHead}</h3>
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
