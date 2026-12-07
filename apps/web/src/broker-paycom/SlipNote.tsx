import { ExplainLink } from "../components/explain";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { lineWhy } from "./explain";
import { fils } from "@payroll/engine";
import { totalOf } from "./model";
import { splitHref, W } from "./words";
import s from "./broker-paycom.module.css";

/**
 * On a person's payslip: the Commission line, only for a person whose
 * commission HR has added to the run. Nothing for everyone else, so
 * every other payslip, in every company, reads as before.
 */
export function CommissionSlipNote(p: { employeeId: string;
  netFils: bigint }) {
  const { state, data } = useDemo();
  const { lang } = useLocale();
  const l = state.brokerPayCom?.added?.lines.find((x) =>
    x.employeeId === p.employeeId);
  if (l === undefined) return null;
  const why = lineWhy(l, data.employee(l.employeeId).name[lang],
    undefined);
  return (
    <div className={s.slip} data-testid="commission-slip">
      <Card as="section" labelledBy="bpc-slip" pad="md">
        <SectionHeader level={3} id="bpc-slip" title={W.slipTitle} />
        <p className={s.lede}>{W.slipLede}</p>
        <ul className={s.list}>
          <li className={s.row}>
            <span className={s.who}>{W.commission}</span>
            <Money value={totalOf([l])} size="sm" tween={false} />
            <span className={s.links}>
              <ExplainLink explanation={why}>{W.why}</ExplainLink>
              <a href={splitHref(l.slot)}>{W.lines}</a>
            </span>
          </li>
          <li className={s.row}>
            <span className={s.who}>{W.slipNet}</span>
            <Money value={fils(p.netFils + BigInt(l.amount))} size="sm"
              tween={false} />
            <span />
          </li>
        </ul>
      </Card>
    </div>
  );
}
