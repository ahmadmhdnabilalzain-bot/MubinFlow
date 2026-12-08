import { useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { DayInput } from "../../broker-docread/DayInput";
import { DocumentUpload } from "../../broker-docread/DocumentUpload";
import { Notes } from "../../broker-docread/Notes";
import { SamplePanel } from "../../broker-docread/SamplePanel";
import { readBrokerDocument } from "../../broker-docread/read";
import type { DocKind } from "../../broker-docread/kinds";
import type { BrokerReading, Note } from "../../broker-docread/types";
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
  onChange: (v: string) => void; type?: string }) {
  return (
    <Field label={p.label}>
      {p.type === "date" ? (
        <DayInput value={p.value} onChange={p.onChange}
          hintClass={s["hint"]} />) : (
        <input type={p.type ?? "text"} value={p.value}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            p.onChange(e.target.value)} />)}
    </Field>);
}

/** The text of a sample file as a download link (no network). */
export function Template(p: { text: string; fileName: string }) {
  const href = `data:text/csv;charset=utf-8,${encodeURIComponent(p.text)}`;
  return (
    <a className={`${b["btn"]} ${b["secondary"]}`} href={href}
      download={p.fileName}>{say("template")}</a>);
}

/** The trade licence: the visitor's own file, or a sample, read by the
 * demo reader. What it read is shown, and the company is filled in. */
export function Licence(p: { onRead: (r: BrokerReading) => void;
  onRemove: () => void }) {
  return (
    <DocumentUpload kind="trade_licence" label={say("co.licenceRead")}
      onRead={p.onRead} onRemove={p.onRemove} />);
}

/** A file chosen or the sample used: gives its name and text. One
 * styled control (a hidden file box behind a button), and the samples
 * of the paper right under it. */
export function FilePick(p: { sample: string; sampleName: string;
  kind: Extract<DocKind, "census" | "vehicle_list">;
  onText: (text: string, name: string) => void }) {
  const [name, setName] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);
  const pick = useRef<HTMLInputElement>(null);
  const take = (text: string, n: string): void => {
    setName(n);
    p.onText(text, n);
    // The same file, read for the notes of the broker's document reader.
    void readBrokerDocument(p.kind, { name: n, mime: "text/csv",
      bytes: new TextEncoder().encode(text) }).then((r) =>
      setNotes(r.notes));
  };
  const ofFile = (f: File): void => void f.text().then((t) =>
    take(t, f.name));
  return (<>
    <div className={s["row"]}>
      <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
        onClick={() => pick.current?.click()}>{say("upload")}</button>
      <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
        onClick={() => take(p.sample, p.sampleName)}>
        {say("useSample")}</button>
      <input ref={pick} type="file" hidden accept=".csv,text/csv,text/plain"
        aria-label={say("upload")} onChange={(e) => {
          const f = e.target.files?.[0];
          if (f !== undefined) ofFile(f);
          e.target.value = "";
        }} />
      {name !== "" && <span className={s["sample"]}>{name}</span>}
    </div>
    <SamplePanel kind={p.kind} onUse={ofFile} />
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
