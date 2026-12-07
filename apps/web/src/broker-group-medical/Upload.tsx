import { useMemo, useState } from "react";
import { fils } from "@payroll/engine";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { uploadAction } from "./build";
import { type CensusRow } from "./census";
import { additionFigures, memberOf } from "./endorse";
import s from "./group-medical.module.css";
import { type GroupCompany } from "./source";
import { COLUMNS, COLUMN_WORDS, readCensusCsv, SAMPLE_CSV }
  from "./upload";
import { useGm } from "./useGm";
import { FormPage } from "./Tabs";
import { say } from "./words";

/** Bulk census upload: read here, checked row by row, applied only when
 * every row is good, and taken back in one step. */
export function Upload(p: { c: GroupCompany; census: CensusRow[];
  emiratesIds: ReadonlySet<string> }) {
  const { lang } = useLocale();
  const { state, dispatch, today, stamp, readOnly } = useGm();
  const toast = useToast();
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("census.csv");
  const [checked, setChecked] = useState(false);
  const result = useMemo(() => checked
    ? readCensusCsv(text, today, p.census, p.c.policy, p.emiratesIds)
    : null, [checked, text, today, p.census, p.c.policy, p.emiratesIds]);
  const ok = result !== null && result.fatal === null &&
    result.problems.length === 0 && result.rows.length > 0;
  const total = result === null ? fils(0n) : fils(result.rows.reduce(
    (t, r) => t + additionFigures(p.c, memberOf(p.c, "x", r.input))
      .totalFils, 0n));
  const apply = (): void => {
    if (result === null || !ok) return;
    dispatch(uploadAction(p.c, result, fileName, state.nextGmEndorsement,
      stamp));
    toast.show(say("up.applied", { n: result.rows.length,
      file: fileName }));
    setText(""); setChecked(false);
  };
  const mine = state.gmUploads.filter((u) => u.companyId === p.c.client.id);
  return (
    <FormPage title={p.c.client.name} lede={say("up.title")}
      companyId={p.c.client.id} tab="upload">
      <section className={s.form} aria-labelledby="gm-up">
        <h2 id="gm-up" className={s.label}>{say("up.title")}</h2>
        <p className={s.note}>{say("up.lede", { cols: COLUMN_WORDS })}
        </p>
        <p className={s.note}>{say("up.sampleLine",
          { cols: COLUMNS.join(", ") })}</p>
        <p className={s.note}>{say("demo")}</p>
        <div className={s.field}>
          <label className={s.label} htmlFor="gm-file">{say("up.file")}
          </label>
          <input id="gm-file" className={s.input} type="file"
            accept=".csv,text/csv" onChange={(e) => {
              const file = e.target.files?.[0];
              if (file === undefined) return;
              setFileName(file.name);
              void file.text().then((t) => { setText(t); setChecked(false); });
            }} />
        </div>
        <div className={s.field}>
          <label className={s.label} htmlFor="gm-paste">
            {say("up.paste")}</label>
          <textarea id="gm-paste" className={s.area} dir="auto" value={text}
            onChange={(e) => { setText(e.target.value); setChecked(false); }}
          />
        </div>
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => { setText(SAMPLE_CSV); setFileName("sample.csv");
              setChecked(false); }}>{say("up.sample")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={text.trim() === ""}
            onClick={() => setChecked(true)}>{say("up.check")}</button>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!ok || readOnly}
            onClick={apply}>{say("up.apply", { n: result?.rows.length ?? 0
            })}</button>
        </div>
        {result?.fatal != null && (
          <p className={s.error} role="alert">{result.fatal}</p>)}
        {result !== null && result.problems.length > 0 && (
          <div role="alert">
            <p className={s.error}>{say("up.problems", { n:
              result.problems.length })}</p>
            <ul className={s.list}>
              {result.problems.map((x, i) => (
                <li key={`${String(x.row)}-${String(i)}`}>
                  <strong>{say("up.row", { row: x.row })}:</strong> {x.text}
                </li>))}
            </ul>
          </div>)}
        {ok && <p className={s.note} data-testid="gm-up-ok">
          {say("up.ok", { n: result.rows.length })}
          <Money value={total} size="sm" /></p>}
      </section>
      <section className={s.form} aria-labelledby="gm-uph">
        <h2 id="gm-uph" className={s.label}>{say("up.history")}</h2>
        {mine.length === 0 && <p className={s.note}>{say("up.none")}</p>}
        <ul className={s.list}>
          {mine.map((u) => (
            <li key={u.id} className={s.line}>
              <span>{u.fileName}, {say("up.rows", { n: u.rows })},{" "}
                {formatDate(u.on, lang)}
                {u.undone ? `, ${say("undone")}` : ""}</span>
              {!u.undone && !readOnly && (
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => dispatch({ type: "broker-gm-upload-undo",
                    id: u.id })}>{say("up.undo")}</button>)}
            </li>))}
        </ul>
      </section>
    </FormPage>
  );
}
