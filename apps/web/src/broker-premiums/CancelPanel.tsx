import { useId, useState } from "react";
import { Explainable } from "../components/explain/Explain";
import { money, text, type Explanation } from "../components/explain/types";
import { useDemo } from "../demo/state";
import { useMakerChecker } from "../demo/makerChecker";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { fils } from "@payroll/engine";
import { cancellable, cancelFigures, cancellationOf, REASONS, reasonWord,
  type CancelFigures } from "./cancel";
import { useBooks } from "./hooks";
import type { Policy } from "./source";
import type { CancelReason } from "./state";
import s from "./bkprem.module.css";
import { DEMO_CANCEL, W } from "./cancel-words";

const rule = (t: string) => ({ text: t, status: "convention" as const,
  statusLabel: null, citation: null });

/** "Why this figure" for the refund: the days and the sum, in fils. */
export function refundWhy(p: Policy, f: CancelFigures): Explanation {
  return { id: `broker-cancel:${p.id}`, title: W.refundTitle,
    subject: p.policyNo,
    summary: "The net premium times the days left over the days in the " +
      "policy year, plus 5% VAT on that, worked to the fils.",
    result: { label: W.refund, value: money(f.refundTotal) },
    inputs: [
      { label: W.netPremium, value: money(p.premiumFils),
        from: "The policy record" },
      { label: W.daysLeft,
        value: text(`${f.left} of ${f.term}`),
        from: "The cancel day and the policy dates" }],
    rules: [rule("Refund = net premium x days left / days in the term, " +
      "rounded half up to the fils."),
    rule("VAT is 5% of the refund, rounded half up to the fils.")],
    steps: [
      { text: `Net premium x ${f.left} / ${f.term}`,
        value: money(f.refundNet), op: "add" },
      { text: "VAT at 5%", value: money(f.refundVat), op: "add" },
      { text: W.refund, value: money(f.refundTotal), op: "total" }],
    notComputed: ["Any fee the insurer may charge is not included."],
    scope: "Demo data: sample policies and sample rates" };
}

/**
 * "Cancel this policy" on a policy page: a reason and a day, the
 * pro-rata refund, the credit note and the commission clawback. Undo
 * until it is sent to the insurer (a simulated step).
 */
export function CancelPanel(p: { policy: Policy }) {
  const { state, dispatch } = useDemo();
  const { lang } = useLocale();
  const books = useBooks();
  const mc = useMakerChecker();
  const toast = useToast();
  const id = useId();
  const own = state.bkPrem;
  const done = cancellationOf(own, p.policy.id);
  const [reason, setReason] = useState<CancelReason>("sold-car");
  const today = books.book.today;
  const [on, setOn] = useState(today);
  const stamp = { by: mc.makerId, role: state.role, on: mc.today };
  const may = state.role !== "it" && state.role !== "hr" && !state.readOnly;
  if (done === undefined && !(cancellable(p.policy, own) && may)) {
    return null;
  }
  if (done !== undefined) {
    const cn = books.invoices.find((v) => v.inv.endorsementId ===
      `cancel-${p.policy.id}`);
    return (
      <Card as="section" labelledBy={id} pad="md">
        <SectionHeader level={3} id={id} title={W.cancelledTitle} />
        <div className={s.stack}>
          <p>{`Cancelled (${reasonWord(done.reason)}) with cover ending ` +
            `on ${formatDate(done.on, lang)}. ${DEMO_CANCEL}`}</p>
          <div className={s.figs}>
            <span>{W.refundBefore} <Money value={done.refundNet}
              size="sm" /></span>
            <span>VAT <Money value={done.refundVat} size="sm" /></span>
            <span>{W.taken} <Money value={fils(done.clawback +
              done.clawbackVat)} size="sm" /></span>
          </div>
          {cn !== undefined && (
            <p>{W.creditNote} <a href={`#/bkprem/invoice/${cn.inv.id}`}>
              {cn.inv.invoiceNo}</a></p>)}
          <p>{done.sentOn === null
            ? W.notSent
            : `Sent to the insurer on ${formatDate(done.sentOn, lang)}.`}
          </p>
          {may && done.sentOn === null && (
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => dispatch({ type: "bkprem-cancel-send",
                  policyId: p.policy.id, stamp })}>
                {W.send}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => dispatch({ type: "bkprem-cancel-undo",
                  policyId: p.policy.id })}>{W.undo}</button>
            </div>)}
        </div>
      </Card>
    );
  }
  const f = cancelFigures(p.policy, on);
  const bad = on < p.policy.start || on > p.policy.end;
  return (
    <Card as="section" labelledBy={id} pad="md">
      <SectionHeader level={3} id={id} title={W.cancelTitle} />
      <form className={s.stack} onSubmit={(e) => {
        e.preventDefault();
        if (bad) return;
        dispatch({ type: "bkprem-cancel", policyId: p.policy.id,
          clientId: p.policy.clientId, reason, on, refundNet: f.refundNet,
          refundVat: f.refundVat, clawback: f.clawback,
          clawbackVat: f.clawbackVat, stamp });
        toast.show("Policy cancelled. The credit note is in the premium " +
          "book. Nothing was sent: this is the Demo", () => dispatch({
          type: "bkprem-cancel-undo", policyId: p.policy.id }));
      }}>
        <label className={s.field}>{W.reason}
          <select className={s.input} value={reason}
            onChange={(e) => setReason(e.target.value as CancelReason)}>
            {REASONS.map((r) => <option key={r.id} value={r.id}>
              {r.label}</option>)}
          </select></label>
        <label className={s.field}>{W.endsOn}
          <input className={s.input} type="date" value={on}
            min={p.policy.start} max={p.policy.end}
            onChange={(e) => setOn(e.target.value)} /></label>
        <div className={s.figs}>
          <span>{`${f.left} of ${f.term} days unused`}</span>
          <Explainable explanation={refundWhy(p.policy, f)}>
            <span>{W.refund} <Money value={f.refundTotal} size="sm" /></span>
          </Explainable>
          <span>{W.taken} <Money value={fils(f.clawback +
            f.clawbackVat)} size="sm" /></span>
        </div>
        <p className={s.note}>{DEMO_CANCEL}</p>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={bad}>{W.cancelTitle}</button>
          {bad && <span className={s.note}>{W.badDay}</span>}
        </div>
      </form>
    </Card>
  );
}
