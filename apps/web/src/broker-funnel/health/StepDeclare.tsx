import b from "../../ui/button.module.css";
import { complete, QUESTIONS } from "./declaration";
import type { Answer, Answers } from "./model";
import { say } from "./words";
import s from "./health.module.css";

/** Step c: the health declaration. Any yes means the insurer looks. */
export function StepDeclare(p: { answers: Answers;
  onAnswer: (id: string, a: Answer) => void; onNext: () => void;
  onBack: () => void }) {
  const ok = complete(p.answers);
  return (
    <form className={s["form"]} onSubmit={(e) => {
      e.preventDefault();
      if (ok) p.onNext();
    }}>
      <h2 className={s["h2"]}>{say("declare.title")}</h2>
      <p className={s["lede"]}>{say("declare.lede")}</p>
      {QUESTIONS.map((q) => (
        <fieldset className={s["question"]} key={q.id}
          data-question={q.id}>
          <legend>{q.text}</legend>
          <div className={s["row"]}>
            {(["yes", "no"] as const).map((a) => (
              <label className={s["radio"]} key={a}>
                <input type="radio" name={q.id} value={a}
                  checked={p.answers[q.id] === a}
                  onChange={() => p.onAnswer(q.id, a)} />
                {say(a === "yes" ? "declare.yes" : "declare.no")}
              </label>))}
          </div>
        </fieldset>))}
      <p className={s["hint"]}>{say("declare.demo")}</p>
      {!ok && <p className={s["hint"]} role="status">
        {say("declare.left")}</p>}
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={p.onBack}>{say("back")}</button>
        <button type="submit" className={`${b["btn"]} ${b["primary"]}`}
          disabled={!ok}>{say("declare.next")}</button>
      </div>
    </form>);
}
