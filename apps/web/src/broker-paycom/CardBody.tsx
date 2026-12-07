import { ExplainLink } from "../components/explain";
import { payeeStatements, PAYEE_WORD } from "../broker-commission/model";
import { useChecks } from "../broker-commission/use";
import { runPhase } from "../demo/derive";
import { useDemo } from "../demo/state";
import { useMakerChecker } from "../demo/makerChecker";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { mayAdd } from "./access";
import { lineWhy } from "./explain";
import { linesOf, MONTH, totalOf } from "./model";
import { SplitLines } from "./SplitLines";
import { DEMO_LINE, fileNote, peopleWord, W } from "./words";
import s from "./broker-paycom.module.css";

/**
 * The card itself: what the statements give the five people, with Add
 * to this pay run and Undo. Once added each person has one Commission
 * line, with Why this figure and a link to their split lines.
 */
export default function CardBody() {
  const { book, checks } = useChecks();
  const { state, data, dispatch } = useDemo();
  const { lang } = useLocale();
  const mc = useMakerChecker();
  const toast = useToast();
  const stamp = { by: mc.makerId, role: state.role, on: mc.today };
  const added = state.brokerPayCom.added;
  const payees = payeeStatements(book, checks);
  const lines = added?.lines ?? linesOf(book, checks);
  const closed = runPhase(data, state) === "file";
  const can = mayAdd(state) && !closed;
  const reason = closed ? W.closed : mayAdd(state) ? null : W.notYours;
  const add = (): void => {
    dispatch({ type: "bpc-add", month: MONTH, lines, stamp });
    toast.show("Commission added to the October pay run. Nothing was " +
      "paid: this is the Demo", () => dispatch({ type: "bpc-undo" }));
  };
  const undo = (): void => dispatch({ type: "bpc-undo" });
  return (
    <div className={s.block} data-testid="broker-paycom">
      <Card as="section" labelledBy="bpc-title" pad="md">
        <SectionHeader level={3} id="bpc-title" title={W.cardTitle} />
        <p className={s.lede}>{W.cardLede}</p>
        <p className={s.figure}>
          {W.cardTitle}: {peopleWord(lines.length)},{" "}
          <Money value={totalOf(lines)} size="md" tween={false} />
        </p>
        <ul className={s.list}>
          {lines.map((l) => {
            const name = data.employee(l.employeeId).name[lang];
            const why = lineWhy(l, name, payees.find((p) =>
              p.payee === l.slot));
            return (
              <li key={l.slot} className={s.row}>
                <span className={s.who}>{name}
                  <small>{PAYEE_WORD(l.slot)}</small></span>
                <Money value={totalOf([l])} size="sm" tween={false} />
                <span className={s.links}>
                  <ExplainLink explanation={why}>{W.why}</ExplainLink>
                  <SplitLines slot={l.slot} mayOpen={state.role === "gm"}
                    statement={payees.find((p) => p.payee === l.slot)} />
                </span>
              </li>);
          })}
        </ul>
        <div className={s.actions}>
          {added === null ? (
            <Button variant="primary" onClick={add} disabled={!can}
              data-testid="bpc-add">{W.add}</Button>
          ) : (
            <Button variant="secondary" onClick={undo} disabled={!can}
              data-testid="bpc-undo">{W.undo}</Button>
          )}
        </div>
        {added !== null && (
          <p className={s.note} data-testid="bpc-added">
            {W.addedBy} {data.employee(added.by).name[lang]} on{" "}
            {added.on}.</p>)}
        {added !== null && <p className={s.note} data-testid="bpc-file-note">
          {fileNote()}</p>}
        {reason !== null && added === null && (
          <p className={s.note}>{reason}</p>)}
        <p className={s.note}>{DEMO_LINE}</p>
      </Card>
    </div>
  );
}
