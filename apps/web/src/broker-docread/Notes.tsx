import { SEVERITY_WORD, W, WHO_WORD } from "./words";
import type { Note } from "./types";
import s from "./broker-docread.module.css";

/** The notes beside a reading, or the line that says there are none. */
export function Notes(p: { notes: readonly Note[]; quiet?: boolean }) {
  if (p.notes.length === 0) {
    return p.quiet === true ? null : <p className={s.muted}>{W.noNotes}</p>;
  }
  return (
    <ul className={s.notes} aria-label={W.notesTitle}>
      {p.notes.map((n, i) => (
        <li key={`${n.rule}-${i}`} className={s.note}
          data-severity={n.severity}>
          <span>{n.text}</span>
          <span className={s.noteMeta}>
            <strong>{SEVERITY_WORD[n.severity]}</strong>
            <span>{WHO_WORD[n.who]}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
