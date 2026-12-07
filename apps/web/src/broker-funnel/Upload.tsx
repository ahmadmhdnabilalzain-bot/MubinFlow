import b from "../ui/button.module.css";
import { useSay } from "./words";
import s from "./funnel.module.css";

/**
 * One simulated upload: a button that adds a SAMPLE file. Nothing is
 * read from a picture; "Demo: documents are read from sample files."
 */
export function Upload(p: { label: string; file: string; done: boolean;
  onAdd(): void; help?: string }) {
  const say = useSay();
  return (
    <div className={s["upload"]}>
      <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
        onClick={p.onAdd} disabled={p.done}>
        {p.done ? say("up.added", { name: p.file }) : p.label}
      </button>
      {p.done && <span className={s["sample"]}>{say("up.sample")}</span>}
      {p.help !== undefined && !p.done && (
        <span className={s["help"]}>{p.help}</span>)}
    </div>);
}
