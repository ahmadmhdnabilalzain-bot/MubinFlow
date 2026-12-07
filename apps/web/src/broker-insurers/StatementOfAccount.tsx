import { Money } from "../ui/Money";
import { Outside } from "../pay/parts";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { Paper, PageHead } from "../ui/templates";
import { fils } from "@payroll/engine";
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
    <section>
      <PageHead title={`${W.statement}, ${a.insurer.name}`}
        lede={DEMO_LINE} crumbs={[HOME_CRUMB,
          { label: a.insurer.name, href: href("insurer", a.insurer.id) }]}
        actions={<button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => window.print()}>Print or save as PDF</button>} />
      <Paper company={data.companyName[lang]} label={W.statement}
        title={`${W.statement}: ${a.insurer.name}`}
        reference="Demo statement" date={formatDate(
          a.lines[a.lines.length - 1]?.date ?? "", lang)}>
        <div className={s.stmtWrap}>
          <table className={s.stmt}>
            <thead><tr><th>Date</th><th>Policy</th><th>Reference</th>
              <th className={s.end}>{W.collected}</th>
              <th className={s.end}>{W.kept}</th>
              <th className={s.end}>{W.net}</th></tr></thead>
            <tbody>
              <tr><td colSpan={5}>Remitted in earlier months (Demo
                history)</td>
              <td className={s.end}><Money value={a.history.net}
                size="sm" /></td></tr>
              {open.map((l) => (
                <tr key={l.id}><td>{formatDate(l.date, lang)}</td>
                  <td>{l.policyNo}</td><td>{l.refNo}</td>
                  <td className={s.end}><Money value={l.collected}
                    size="sm" signed /></td>
                  <td className={s.end}><Money
                    value={fils(l.commission + l.vat)} size="sm" signed />
                  </td>
                  <td className={s.end}><Money value={l.net} size="sm"
                    signed /></td></tr>))}
              {released.map((r) => (
                <tr key={r.id}><td>{formatDate(r.releasedOn ?? "", lang)}
                </td><td colSpan={4}>Remitted: {r.no}</td>
                <td className={s.end}><Money value={fils(-r.net)}
                  size="sm" signed /></td></tr>))}
              <tr><th colSpan={5}>Balance still to remit</th>
                <th className={s.end}><Money value={a.toRemit}
                  size="sm" /></th></tr>
            </tbody>
          </table>
        </div>
      </Paper>
    </section>
  );
}
