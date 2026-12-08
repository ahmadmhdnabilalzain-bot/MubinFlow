import { checkFields } from "./checks";
import { fieldsOf, KIND_TITLE, type DocKind } from "./kinds";
import { Notes } from "./Notes";
import { Preview } from "./Preview";
import type { BrokerReading, CheckCtx, Fields } from "./types";
import { MARK_WORD, W } from "./words";
import s from "./broker-docread.module.css";

/**
 * One reading: the preview, each field (typed over where the reader
 * could not read it) and the notes. Editing a field runs the checks
 * again on what is typed, so a note follows the correction. Nothing
 * here blocks: the host decides what to do with the reading.
 */
export function ReadingCard(p: { reading: BrokerReading; file: File | null;
  ctx: CheckCtx; onEdit(r: BrokerReading): void; onRemove(): void }) {
  const r = p.reading;
  const defs = fieldsOf(r.kind);
  const edit = (key: string, value: string): void => {
    const fields: Fields = { ...r.fields, [key]: value };
    if (value.trim() === "") delete fields[key];
    const missing = defs.filter((d) => d.required && fields[d.key] ===
      undefined).map((d) => d.key);
    p.onEdit({ ...r, fields, missing, ok: Object.keys(fields).length > 0,
      notes: [...r.notes.filter((n) => n.rule === "wrong-paper"),
        ...checkFields(r.kind, fields, p.ctx)] });
  };
  // What was read, said in one plain line (the boxes below hold it too).
  const values = defs.filter((d) => (r.fields[d.key] ?? "") !== "")
    .map((d) => `${d.label}: ${r.fields[d.key]}`).join(". ");
  const summary = !r.ok ? W.readNone : r.missing.length > 0 ? W.readSome
    : W.readOk;
  return (
    <section className={s.reading} aria-label={`${KIND_TITLE[r.kind]}: ` +
      r.fileName}>
      <div className={s.head}>
        <h3 className={s.title}>{KIND_TITLE[r.kind]}</h3>
        <button type="button" className={s.link} onClick={p.onRemove}>
          {W.remove}</button>
      </div>
      <p className={s.muted} role="status">{summary} {r.basis !== "" &&
        !r.ok ? r.basis : ""}</p>
      {values !== "" && (
        <p className={s.summary} data-testid="read-values">
          {W.readValues} {values}.</p>)}
      <div className={s.body} data-preview={p.file === null ? "no" : "yes"}>
        {p.file !== null && <Preview file={p.file} name={r.fileName} />}
        {defs.length > 0 ? (
          <ul className={s.fields} aria-label={W.fields}>
            {defs.map((d) => {
              const v = r.fields[d.key];
              const typed = v === undefined || v === "";
              return (
                <li key={d.key} className={s.field}>
                  <label>
                    <span>{d.label}</span>
                    <span className={s.mark} data-mark={typed ? "unsure"
                      : "sure"}>{typed ? MARK_WORD.unsure : MARK_WORD.sure}
                    </span>
                  </label>
                  <input value={v ?? ""} aria-label={d.label}
                    onChange={(e) => edit(d.key, e.target.value)} />
                  {typed && d.required && <small>{W.typeIt}</small>}
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className={s.fields} aria-label={W.fields}>
            {Object.entries(r.fields).map(([k, v]) => (
              <li key={k} className={s.field}><span>{SHEET_WORD[k] ?? k}:
                {" "}{v}</span></li>
            ))}
          </ul>
        )}
      </div>
      <Notes notes={r.notes} />
      <p className={s.muted}>{W.goOn}</p>
    </section>
  );
}

const SHEET_WORD: Record<string, string> = { members: "Members",
  dependants: "Dependants", withDob: "With a date of birth",
  vehicles: "Vehicles" };

export type { DocKind };
