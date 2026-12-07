import { useEffect } from "react";
import { Progress } from "./Progress";
import { StepAbout } from "./StepAbout";
import { StepCar } from "./StepCar";
import { StepDone } from "./StepDone";
import { StepPay } from "./StepPay";
import { StepQuotes } from "./StepQuotes";
import { FUNNEL_TODAY, useJourney } from "./useJourney";
import type { Prefill } from "./known";
import type { Journey } from "./types";
import { useSay } from "./words";
import s from "./funnel.module.css";

/**
 * The motor journey for individuals: one screen per step, progress
 * shown, back works, and the answers are kept in the store so a reload
 * lands where the visitor was. A link that already has a paid journey
 * shows the policy; "Start another quote" begins a new one.
 */
export function MotorJourney(p: { link: string; pre: Prefill | null }) {
  const say = useSay();
  const jr = useJourney(p.link, p.pre);
  const j = jr.journey;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (j === null) jr.begin(); }, [j === null]);
  if (j === null) return null;
  const turn = Number(j.id.replace(/^fj-/, "")) - 1;
  const card = (x: Journey) => x.choice === null ? undefined
    : jr.cardsOf(x, x.choice.cover).find((c) =>
      c.insurerId === x.choice?.insurerId);
  const chosen = card(j);
  return (
    <>
      <div className={s["main"]}>
        <Progress step={j.step} />
        {j.step === "about" && (
          <StepAbout about={j.about} prefilled={p.pre !== null}
            onNext={(a) => jr.saveAbout(j, a)} />)}
        {j.step === "car" && (
          <StepCar car={j.car} about={j.about} turn={turn}
            today={FUNNEL_TODAY} onSave={(c) => jr.patchCar(j, c)}
            onNext={(c) => jr.saveCar(j, c)}
            onBack={() => jr.goTo(j, "about")} />)}
        {j.step === "quotes" && (
          <StepQuotes j={j} cardsOf={(c) => jr.cardsOf(j, c)}
            onTicks={(c, i, t) => jr.setTicks(j, c, i, t)}
            onChoose={(c) => jr.choose(j, c)}
            onBack={() => jr.goTo(j, "car")} />)}
        {j.step === "pay" && chosen !== undefined && (
          <StepPay j={j} card={chosen} onPay={() => jr.pay(j, chosen,
            "card")} onLink={() => jr.saveWithLink(j, chosen)}
          onOpenLink={() => jr.pay(j, chosen, "link")}
          onBack={() => jr.goTo(j, "quotes", { status: "open" })} />)}
        {j.step === "pay" && chosen === undefined && (
          <p role="status">{say("quotes.none")}</p>)}
        {j.step === "done" && (
          <StepDone j={j} onNew={() => jr.begin()} />)}
      </div>
    </>);
}
