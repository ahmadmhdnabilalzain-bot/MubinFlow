import { useState, type ChangeEvent, type ReactNode } from "react";
import { DocumentUpload } from "../../broker-docread/DocumentUpload";
import { Notes } from "../../broker-docread/Notes";
import { readBrokerDocument } from "../../broker-docread/read";
import type { DocKind } from "../../broker-docread/kinds";
import type { Note } from "../../broker-docread/types";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { brokerBook } from "../../broker-client/viewer";
import { fleetValue, type VehicleRow } from "./parse";
import { say } from "./words";
import s from "./corporate.module.css";

/** A labelled field; the control goes inside the label. */
export function Field(p: { label: string; children: ReactNode }) {
  return <label className={s["field"]}>{p.label}{p.children}</label>;
}

/** A text input as a controlled field. */
export function Text(p: { label: string; value: string;
  onChange: (v: string) => void; type?: string; min?: string }) {
  return (
    <Field label={p.label}>
      <input type={p.type ?? "text"} value={p.value} min={p.min}
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          p.onChange(e.target.value)} />
    </Field>);
}

/** The text of a sample file as a download link (no network). */
export function Template(p: { text: string; fileName: string }) {
  const href = `data:text/csv;charset=utf-8,${encodeURIComponent(p.text)}`;
  return (
    <a className={`${b["btn"]} ${b["secondary"]}`} href={href}
      download={p.fileName}>{say("template")}</a>);
}

/** The trade licence: a sample file name, drawn as a SAMPLE, or the
 * visitor's own file read by the demo reader (its notes sit beside it). */
export function Licence(p: { value: string; onChange: (v: string) => void }) {
  return (<>
    <div className={s["row"]}>
      <Field label={say("co.licenceFile")}>
        <input type="file" onChange={(e) =>
          p.onChange(e.target.files?.[0]?.name ?? "")} />
      </Field>
      <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
        onClick={() => p.onChange("trade-licence-sample.pdf")}>
        {say("co.licenceSample")}</button>
      {p.value !== "" && (
        <span className={s["sample"]}>{p.value}{say("sample")}</span>)}
    </div>
    <DocumentUpload kind="trade_licence" label={say("co.licenceRead")}
      onRead={(r) => p.onChange(r.fileName)} />
  </>);
}

/** A file chosen or the sample used: gives its name and text. */
export function FilePick(p: { sample: string; sampleName: string;
  kind: Extract<DocKind, "census" | "vehicle_list">;
  onText: (text: string, name: string) => void }) {
  const [name, setName] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);
  const take = (text: string, n: string): void => {
    setName(n);
    p.onText(text, n);
    // The same file, read for the notes of the broker's document reader.
    void readBrokerDocument(p.kind, { name: n, mime: "text/csv",
      bytes: new TextEncoder().encode(text) }).then((r) =>
      setNotes(r.notes));
  };
  return (<>
    <div className={s["row"]}>
      <Field label={say("upload")}>
        <input type="file" accept=".csv,text/csv,text/plain"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f !== undefined) void f.text().then((t) => take(t, f.name));
          }} />
      </Field>
      <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
        onClick={() => take(p.sample, p.sampleName)}>
        {say("useSample")}</button>
      {name !== "" && <span className={s["sample"]}>{name}</span>}
    </div>
    <Notes notes={notes} quiet />
  </>);
}

export function Problems(p: { rows: readonly string[] }) {
  if (p.rows.length === 0) return null;
  return (
    <div role="alert">
      <p className={s["error"]}>{say("problems")}</p>
      <ul className={s["problems"]}>
        {p.rows.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>);
}

export function Vehicles(p: { rows: readonly VehicleRow[] }) {
  if (p.rows.length === 0) return null;
  return (
    <>
      <dl className={s["figures"]}>
        <div className={s["figure"]}><dt>{say("fig.vehicles")}</dt>
          <dd>{p.rows.length}</dd></div>
        <div className={s["figure"]}><dt>{say("fig.value")}</dt>
          <dd><Money value={fleetValue(p.rows)} size="sm" /></dd></div>
      </dl>
      <div className={s["tableWrap"]}>
        <table className={s["table"]} data-testid="vehicle-rows">
          <thead><tr>
            <th>{say("col.make")}</th><th>{say("col.model")}</th>
            <th>{say("col.year")}</th><th>{say("col.value")}</th>
            <th>{say("col.plate")}</th></tr></thead>
          <tbody>
            {p.rows.map((r) => (
              <tr key={r.plate}><td>{r.make}</td><td>{r.model}</td>
                <td>{r.year}</td>
                <td><Money value={r.valueFils} size="sm" /></td>
                <td>{r.plate}</td></tr>))}
          </tbody>
        </table>
      </div>
    </>);
}

/** The insurers of the demo panel, for "current insurer". */
export function InsurerSelect(p: { value: string;
  onChange: (v: string) => void }) {
  return (
    <Field label={say("insurer")}>
      <select value={p.value}
        onChange={(e) => p.onChange(e.target.value)}>
        <option value={say("insurer.none")}>{say("insurer.none")}</option>
        {brokerBook().insurers.map((i) => (
          <option key={i.id} value={i.name}>{i.name}</option>))}
      </select>
    </Field>);
}
