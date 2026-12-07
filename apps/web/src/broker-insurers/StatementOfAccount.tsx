import { Money } from "../ui/Money";
import { Outside } from "../pay/parts";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { Paper, PageHead } from "../ui/templates";
import { PrintPdf, reportPdf } from "../pdf";
import type { PdfDoc } from "../pdf/types";
import type { Cell } from "../lib/csv";
import { fils, type Fils } from "@payroll/engine";
import { Amt } from "./Amt";
import s from "./insurers.module.css";
import { monthOf } from "./model";
import { useRemit } from "./use";
import { DEMO_LINE, HOME_CRUMB, href, W } from "./words";

/**
 * `#/broker-insurers/statement/<insurer>`: the statement of account the
 * broker could send an insurer, as a page that prints (Demo). It lists
 * every line of the open months, the remittances and the balance.
 */
export function StatementOfAccount(p: { id: string }) {
  const { accounts } = useRemit();
  const { lang } = useLocale();
  const { data } = useDemo();
  const a = accounts.find((x) => x.insurer.id === p.id);
  if (a === undefined) return <Outside />;
  const open = a.lines.filter((l) => monthOf(l.date) >= monthOf(
    a.lines[a.lines.length - 1]?.date ?? ""));
  const released = a.remittances.filter((r) => r.releasedBy !== null);
  return (
    <div className={s.page}>
      <PageHead title={`${W.statement}, ${a.insurer.name}`}
        lede={DEMO_LINE} crumbs={[HOME_CRUMB,
          { label: a.insurer.name, href: href("insurer", a.insurer.id) }]}
        actions={<PrintPdf label={W.print}
          className={`${b.btn} ${b.primary}`} doc={() => statementDoc(
            `${W.statement}: ${a.insurer.name}`, a.history.net,
            open.map((l) => [formatDate(l.date, lang), l.policyNo, l.refNo,
              { fils: l.collected }, { fils: fils(l.commission + l.vat) },
              { fils: l.net }]),
            released.map((r) => [formatDate(r.releasedOn ?? "", lang),
              `${W.remittedWord}: ${r.no}`, "", "", "",
              { fils: fils(-r.net), signed: true }]), a.toRemit)} />} />
      <Paper company={data.companyName[lang]} label={W.statement}
        title={`${W.statement}: ${a.insurer.name}`}
        reference="Demo statement" date={formatDate(
          a.lines[a.lines.length - 1]?.date ?? "", lang)}>
        <div className={s.stmtWrap}>
          <table className={s.stmt}>
            <thead><tr><th>{W.date}</th><th>{W.policyCol}</th>
              <th>{W.reference}</th>
              <th className={s.end}>{W.collected}</th>
              <th className={s.end}>{W.kept}</th>
              <th className={s.end}>{W.net}</th></tr></thead>
            <tbody>
              <tr><td colSpan={5}>{W.earlier}</td>
              <td className={s.end}><Money value={a.history.net}
                size="sm" /></td></tr>
              {open.map((l) => (
                <tr key={l.id}><td>{formatDate(l.date, lang)}</td>
                  <td>{l.policyNo}</td><td>{l.refNo}</td>
                  <td className={s.end}><Amt v={l.collected} /></td>
                  <td className={s.end}><Amt v={fils(l.commission + l.vat)} />
                  </td>
                  <td className={s.end}><Amt v={l.net} /></td></tr>))}
              {released.map((r) => (
                <tr key={r.id}><td>{formatDate(r.releasedOn ?? "", lang)}
                </td><td colSpan={4}>{`${W.remittedWord}: ${r.no}`}</td>
                <td className={s.end}><Amt v={fils(-r.net)} /></td></tr>))}
              <tr><th colSpan={5}>{W.balance}</th>
                <th className={s.end}><Money value={a.toRemit}
                  size="sm" /></th></tr>
            </tbody>
          </table>
        </div>
      </Paper>
    </div>
  );
}

/** The statement as the official PDF: the same rows the page draws. */
function statementDoc(title: string, earlier: Fils, lines: Cell[][],
  released: Cell[][], balance: Fils): PdfDoc {
  return reportPdf({ title, note: DEMO_LINE,
    columns: [{ label: W.date }, { label: W.policyCol },
      { label: W.reference }, { label: W.collected, money: true },
      { label: W.kept, money: true }, { label: W.net, money: true }],
    rows: [[W.earlier, "", "", "", "", { fils: earlier }], ...lines,
      ...released],
    total: [W.balance, "", "", "", "", { fils: balance }] });
}
