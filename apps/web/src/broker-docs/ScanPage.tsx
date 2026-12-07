import { dayWords } from "../broker-links/text";
import { useMemo, useState } from "react";
import { useDemo } from "../demo/state";
import { Card, SectionHeader } from "../ui/kit";
import { FilterList } from "../ui/templates";
import { useBrokerBook } from "./useBrokerBook";
import { navigate } from "../demo/route";
import { type SampleReading, type ScanKind, SCAN_KINDS, SCAN_TITLE,
  readSample, scanKindsFor } from "./sample";
import { SampleCard } from "./SampleCard";
import { MARK_WORD, SCAN_LEDE, SCAN_WORD as W } from "./words";
import s from "./broker-docs.module.css";

/**
 * `#/broker-docs/scan`. Pick the paper and the client (and the vehicle
 * for a registration card), scan the sample, check each field and file
 * it. Filing needs every field checked and a value in each. A filed
 * reading can be taken back (the line stays in the trail).
 */
export function ScanPage() {
  const book = useBrokerBook();
  const { state, dispatch } = useDemo();
  const [kind, setKind] = useState<ScanKind>("registration_card");
  const [clientId, setClientId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [reading, setReading] = useState<SampleReading | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("");

  const clients = useMemo(() => book.clients.filter((c) =>
    scanKindsFor(book, c.id).includes(kind)), [book, kind]);
  const vehicles = useMemo(() => book.vehicles.filter((v) =>
    v.ownerId === clientId), [book, clientId]);
  const filed = state.brokerFiled.filter((r) => !r.undone);

  const scan = (): void => {
    const next = readSample(book, { kind, clientId,
      vehicleId: kind === "registration_card" ? vehicleId : null });
    setReading(next);
    setNote("");
    setChecked({});
    setValues(next === null ? {} : Object.fromEntries(next.fields.map(
      (f) => [f.key, f.value])));
  };

  const complete = reading !== null && reading.fields.every((f) =>
    checked[f.key] === true && (values[f.key] ?? "").trim() !== "");

  const file = (): void => {
    if (reading === null || !complete) return;
    dispatch({ type: "broker-docs-file", reading: {
      kind: reading.kind, clientId: reading.clientId,
      vehicleId: reading.vehicleId, role: state.role, on: book.today,
      fields: reading.fields.map((f) => ({ key: f.key, label: f.label,
        value: values[f.key] ?? "", mark: f.mark,
        corrected: (values[f.key] ?? "") !== f.value })) } });
    setNote("Filed on the client's record. It is in the list below.");
    setReading(null);
    setChecked({});
    setValues({});
  };

  const nameOf = (id: string): string =>
    book.clients.find((c) => c.id === id)?.name ?? id;

  return (
    <div className={s.page}>
      <SectionHeader level={2} title={W.title}
        sub={SCAN_LEDE} />
      <Card className={s.form}>
        <fieldset className={s.field}>
          <legend>{W.paper}</legend>
          {SCAN_KINDS.map((k) => (
            <label key={k} className={s.choice}>
              <input type="radio" name="kind" value={k}
                checked={kind === k} onChange={() => {
                  setKind(k); setClientId(""); setVehicleId("");
                  setReading(null); }} />
              {SCAN_TITLE[k]}
            </label>
          ))}
        </fieldset>
        <label className={s.field}>{W.client}
          <select value={clientId} onChange={(e) => {
            setClientId(e.target.value); setVehicleId("");
            setReading(null); }}>
            <option value="">{W.chooseClient}</option>
            {clients.map((c) => <option key={c.id} value={c.id}>
              {c.name}</option>)}
          </select>
        </label>
        {kind === "registration_card" && clientId !== "" && (
          <label className={s.field}>{W.vehicle}
            <select value={vehicleId} onChange={(e) => {
              setVehicleId(e.target.value); setReading(null); }}>
              <option value="">{W.chooseVehicle}</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>
                {v.plate}, {v.make} {v.model}</option>)}
            </select>
          </label>
        )}
        <button type="button" className={s.primary}
          disabled={clientId === "" || (kind === "registration_card"
            && vehicleId === "")} onClick={scan}>{W.scan}</button>
      </Card>

      {reading !== null && (
        <Card className={s.form}>
          <SampleCard kind={reading.kind} title={reading.title}
            fields={reading.fields} values={values} />
          <ul className={s.checks} aria-label={W.fieldsToCheck}>
            {reading.fields.map((f) => (
              <li key={f.key} className={s.check}>
                <label>
                  <span className={s.fieldName}>{f.label}
                    <span className={s.mark} data-mark={f.mark}>
                      {MARK_WORD[f.mark]}</span></span>
                  <input value={values[f.key] ?? ""} aria-label={f.label}
                    onChange={(e) => setValues({ ...values,
                      [f.key]: e.target.value })} />
                </label>
                <small>{f.basis}</small>
                <label className={s.tick}>
                  <input type="checkbox" checked={checked[f.key] === true}
                    onChange={(e) => setChecked({ ...checked,
                      [f.key]: e.target.checked })} />
                  {W.checked}
                </label>
              </li>
            ))}
          </ul>
          <button type="button" className={s.primary} disabled={!complete}
            onClick={file}>{W.file}</button>
        </Card>
      )}
      {note !== "" && <p role="status" className={s.note}>{note}</p>}

      {filed.length > 0 && <FilterList title={W.filedHead}
        lede="Taking a reading back marks it undone; the trail keeps it."
        rows={filed} rowKey={(r) => String(r.id)} summary={[]}
        searchText={(r) => `${nameOf(r.clientId)} ${r.kind}`}
        columns={[
          { key: "c", label: W.client, render: (r) => nameOf(r.clientId) },
          { key: "p", label: W.paper, render: (r) => SCAN_TITLE[r.kind] },
          { key: "d", label: W.filedOn, render: (r) => dayWords(r.on) },
          { key: "f", label: W.fields, end: true, render: (r) =>
            `${r.fields.length}` },
          { key: "u", label: "", end: true, render: (r) => (
            <button type="button" className={s.link}
              onClick={() => dispatch({ type: "broker-docs-file-undo",
                id: r.id })}>{W.takeBack}</button>) },
        ]}
        rowHref={(r) => `#/broker-docs/onboarding/${r.clientId}`}
        empty="No documents filed yet." />}
      <button type="button" className={s.link}
        onClick={() => navigate("broker-docs", "onboarding")}>
        {W.checklists}</button>
    </div>
  );
}
