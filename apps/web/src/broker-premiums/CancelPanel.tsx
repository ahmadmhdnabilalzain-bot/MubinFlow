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

export const DEMO_CANCEL = "Demo: nothing is sent to the insurer or paid " +
  "to the client; the credit note and the clawback are recorded here.";

const rule = (t: string) => ({ text: t, status: "convention" as const,
  statusLabel: null, citation: null });

/** "Why this figure" for the refund: the days and the sum, in fils. */
export function refundWhy(p: Policy, f: CancelFigures): Explanation {
  return { id: `broker-cancel:${p.id}`, title: "Refund of unused premium",
    subject: p.policyNo,
    summary: "The net premium times the days left over the days in the " +
      "policy year, plus 5% VAT on that, worked to the fils.",
    result: { label: "Refund", value: money(f.refundTotal) },
    inputs: [
      { label: "Net premium of the policy", value: money(p.premiumFils),
        from: "The policy record" },
      { label: "Days left in the policy year",
        value: text(`${f.left} of ${f.term}`),
        from: "The cancel day and the policy dates" }],
    rules: [rule("Refund = net premium x days left / days in the term, " +
      "rounded half up to the fils."),
    rule("VAT is 5% of the refund, rounded half up to the fils.")],
    steps: [
      { text: `Net premium x ${f.left} / ${f.term}`,
        value: money(f.refundNet), op: "add" },
      { text: "VAT at 5%", value: money(f.refundVat), op: "add" },
      { text: "Refund", value: money(f.refundTotal), op: "total" }],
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
        <SectionHeader level={3} id={id} title="Policy cancelled" />
        <div className={s.stack}>
          <p>{`Cancelled (${reasonWord(done.reason)}) with cover ending ` +
            `on ${formatDate(done.on, lang)}. ${DEMO_CANCEL}`}</p>
          <div className={s.figs}>
            <span>Refund before VAT <Money value={done.refundNet}
              size="sm" /></span>
            <span>VAT <Money value={done.refundVat} size="sm" /></span>
            <span>Commission taken back <Money value={fils(done.clawback +
              done.clawbackVat)} size="sm" /></span>
          </div>
          {cn !== undefined && (
            <p>Credit note <a href={`#/bkprem/invoice/${cn.inv.id}`}>
              {cn.inv.invoiceNo}</a></p>)}
          <p>{done.sentOn === null
            ? "Not yet sent to the insurer. You can still undo it."
            : `Sent to the insurer on ${formatDate(done.sentOn, lang)}.`}
          </p>
          {may && done.sentOn === null && (
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => dispatch({ type: "bkprem-cancel-send",
                  policyId: p.policy.id, stamp })}>
                Send to the insurer (Demo)</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => dispatch({ type: "bkprem-cancel-undo",
                  policyId: p.policy.id })}>Undo the cancellation</button>
            </div>)}
        </div>
      </Card>
    );
  }
  const f = cancelFigures(p.policy, on);
  const bad = on < p.policy.start || on > p.policy.end;
  return (
    <Card as="section" labelledBy={id} pad="md">
      <SectionHeader level={3} id={id} title="Cancel this policy" />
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
        <label className={s.field}>Reason
          <select className={s.input} value={reason}
            onChange={(e) => setReason(e.target.value as CancelReason)}>
            {REASONS.map((r) => <option key={r.id} value={r.id}>
              {r.label}</option>)}
          </select></label>
        <label className={s.field}>Cover ends on
          <input className={s.input} type="date" value={on}
            min={p.policy.start} max={p.policy.end}
            onChange={(e) => setOn(e.target.value)} /></label>
        <div className={s.figs}>
          <span>{`${f.left} of ${f.term} days unused`}</span>
          <Explainable explanation={refundWhy(p.policy, f)}>
            <span>Refund <Money value={f.refundTotal} size="sm" /></span>
          </Explainable>
          <span>Commission taken back <Money value={fils(f.clawback +
            f.clawbackVat)} size="sm" /></span>
        </div>
        <p className={s.note}>{DEMO_CANCEL}</p>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={bad}>Cancel this policy</button>
          {bad && <span className={s.note}>Choose a day inside the policy
            dates.</span>}
        </div>
      </form>
    </Card>
  );
}
