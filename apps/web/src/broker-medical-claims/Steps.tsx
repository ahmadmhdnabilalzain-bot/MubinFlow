import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { BROKER_NOW } from "../broker-claimdesk/source";
import { deskNow, msToInstant } from "../broker-claimdesk/clock";
import { useLocale } from "../i18n/LocaleProvider";
import { Button } from "../ui/Button";
import type { MedicalClaimRow } from "./source";
import { actorOf, movesFrom, type MedStatus } from "./state";
import * as W from "./words";
import { pick } from "./words";
import s from "./medical.module.css";

/** The roles that may move a medical claim (the claims pages' seats). */
const MAY = ["gm", "manager", "employee"];

/**
 * The steps on one medical claim: ours (received, sent to the
 * administrator, close) and, as its own section, the administrator's
 * answer (reviewing, accepted, declined, more information, paid or
 * authorised). Each press is one audited store action stamped with the
 * demo clock. Says who acts now, so a return keeps its history and its
 * next actor.
 */
export function Steps({ r }: { r: MedicalClaimRow }) {
  const { lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const [opened] = useState(() => deskNow(BROKER_NOW,
    typeof performance === "undefined" ? 0 : performance.now()));
  const L = (p: W.Pair): string => pick(p, lang);
  const can = MAY.includes(state.role) && !state.readOnly;
  const moves = movesFrom(r.status, r.kind);
  const ours = moves.filter((m) => m.kind === "ours");
  const answers = moves.filter((m) => m.kind === "answer");
  const press = (to: MedStatus): void => {
    const visit = typeof performance === "undefined" ? 0
      : performance.now();
    dispatch({ type: "broker-medical-step", claimId: r.id, step: {
      from: r.status, status: to, by: personFor(data, state.role),
      role: state.role, at: msToInstant(Math.max(opened,
        deskNow(BROKER_NOW, visit))), note: pick(W.STEP_NOTE[to], lang) } });
  };
  const oursLabel = (to: MedStatus): string =>
    r.status === "more-information-needed" ? L(W.RESEND_BUTTON)
      : L(W.OURS_BUTTON[to] ?? W.RESEND_BUTTON);
  return (
    <section className={s.steps} data-medical-steps={r.id}>
      <h2 className={s.stepsTitle}>{L(W.NEXT_H)}</h2>
      <p className={s.actor} data-medical-actor={actorOf(r.status)}>
        {L(W.WHO_NOW[actorOf(r.status)])}</p>
      {r.status === "more-information-needed" && <p>{L(W.MORE_INFO_NOTE)}</p>}
      {!can && <p>{L(W.VIEW_ONLY)}</p>}
      {ours.length > 0 && (
        <div className={s.bar}>
          {ours.map((m) => (
            <Button key={m.to} variant="primary" disabled={!can}
              data-medical-move={m.to} onClick={() => press(m.to)}>
              {oursLabel(m.to)}
            </Button>
          ))}
        </div>
      )}
      {answers.length > 0 && (
        <>
          <h2 className={s.stepsTitle}>{L(W.ANSWER_H)}</h2>
          <p className={s.hint}>{L(W.ANSWER_LEDE)}</p>
          <div className={s.bar}>
            {answers.map((m) => (
              <Button key={m.to} variant="secondary" disabled={!can}
                data-medical-move={m.to} onClick={() => press(m.to)}>
                {L(W.ANSWER_BUTTON[m.to] ?? W.ANSWER_BUTTON.accepted!)}
              </Button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
