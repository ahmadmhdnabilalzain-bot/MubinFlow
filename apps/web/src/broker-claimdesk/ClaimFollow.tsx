import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { followUpFor } from "./followup";
import { when, whenMs } from "./format";
import type { DeskRow } from "./rows";
import type { FollowStep } from "./state";
import s from "./desk.module.css";
import type { Desk } from "./useDesk";
import { useSay } from "./words";

/** The follow-up for the step the insurer is on: the polite letter, the
 * calls logged, and the two presses (send the follow-up, log a call). */
export function ClaimFollow(p: { row: DeskRow; d: Desk }) {
  const say = useSay();
  const { lang } = useLocale();
  const toast = useToast();
  const { claim: c, stage, timer } = p.row;
  const step: FollowStep | null = stage.step === "register" ? "register"
    : stage.step === "second" ? "second" : null;
  if (step === null || timer === null) {
    return <p>{say("follow.noTimer")}</p>;
  }
  const text = followUpFor(c, p.row.deskName, step);
  const mine = <T extends { claimId: string; step: FollowStep }>(xs:
    readonly T[]): T[] => xs.filter((x) => x.claimId === c.id
    && x.step === step);
  const sent = mine(p.d.story.bcdFollowUps);
  const calls = mine(p.d.story.bcdCalls);
  const may = !p.d.readOnly;
  const follow = (): void => {
    p.d.dispatch({ type: "broker-claimdesk-followup", followUp: {
      ...p.d.stamp(), claimId: c.id, step, to: p.row.deskName, text } });
    toast.show(say("toast.followUp", { to: p.row.deskName }));
  };
  const call = (): void => {
    p.d.dispatch({ type: "broker-claimdesk-call", call: {
      ...p.d.stamp(), claimId: c.id, step,
      note: `Called ${p.row.deskName} about ${c.claimNo}.` } });
    toast.show(say("toast.called"));
  };
  return (
    <section className={s.block} id="desk-form-follow">
      <p className={s.demo}>{say("demo")}</p>
      <h2>{say("follow.title")}</h2>
      <p>{say("claim.next.wait", { due: whenMs(timer.dueAt, lang) })}</p>
      <h3>{say("follow.text")}</h3>
      <pre className={s.mail}>{text}</pre>
      {sent.map((f) => (
        <p key={f.id} role="status">{say("follow.sent",
          { at: when(f.at, lang) })}</p>))}
      <h3>{say("follow.calls")}</h3>
      {calls.length === 0 ? <p>{say("follow.noCalls")}</p> : (
        <ul className={s.list}>
          {calls.map((n) => (
            <li key={n.id}>{when(n.at, lang)}: {n.note}</li>))}
        </ul>)}
      {may && (
        <div className={s.row}>
          {sent.length === 0 && (
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={!timer.late} onClick={follow}>
              {say("btn.followUp")}</button>)}
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!timer.late} onClick={call}>{say("btn.call")}
          </button>
        </div>)}
    </section>
  );
}
