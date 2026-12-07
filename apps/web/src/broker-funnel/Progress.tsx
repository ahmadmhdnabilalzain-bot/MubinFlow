import { STEPS, type JourneyStep } from "./types";
import { useSay } from "./words";
import s from "./funnel.module.css";

/** Where the visitor is: a line of five bars and the step in words. */
export function Progress(p: { step: JourneyStep }) {
  const say = useSay();
  const at = STEPS.indexOf(p.step);
  return (
    <div className={s["progress"]}>
      <p className={s["help"]} aria-live="polite">{say("progress", {
        n: at + 1, total: STEPS.length, name: say(`step.${p.step}`) })}</p>
      <ol className={s["bars"]} aria-hidden="true">
        {STEPS.map((x, i) => (
          <li key={x} className={s["bar"]} data-on={i <= at} />))}
      </ol>
    </div>);
}
