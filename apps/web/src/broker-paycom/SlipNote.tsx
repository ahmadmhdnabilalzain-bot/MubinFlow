import { ExplainLink } from "../components/explain";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { lineWhy } from "./explain";
import type { Fils } from "@payroll/engine";
import { totalOf } from "./model";
import { payeeStatements } from "../broker-commission/model";
import { useChecks } from "../broker-commission/use";
import { SplitLines } from "./SplitLines";
import { W } from "./words";
import s from "./broker-paycom.module.css";

/** The split lines of the slip's person (the books are read here only,
 * so a payslip with no commission reads nothing of them). */
function SlipSplit(p: { slot: string; mayOpen: boolean }) {
  const { book, checks } = useChecks();
  return <SplitLines slot={p.slot} mayOpen={p.mayOpen}
    statement={payeeStatements(book, checks).find((x) =>
      x.payee === p.slot)} />;
}

/**
 * On a person's payslip: the Commission line, only for a person whose
 * commission HR has added to the run. Nothing for everyone else, so
 * every other payslip, in every company, reads as before.
 */
export function CommissionSlipNote(p: { employeeId: string;
  netFils: Fils }) {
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
              <SlipSplit slot={l.slot} mayOpen={state.role === "gm"} />
            </span>
          </li>
          <li className={s.row}>
            <span className={s.who}>{W.slipNet}</span>
            <Money value={p.netFils} size="sm" tween={false} />
            <span />
          </li>
        </ul>
      </Card>
    </div>
  );
}
