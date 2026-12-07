import { useState } from "react";
import { addDays, fils, type Fils } from "@payroll/engine";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { AedField } from "../broker-quotes/fields";
import { SAMPLE_CARD } from "../broker-quotes/risk";
import { defaultEffective, effectiveProblem, fleetBody, fleetFigures }
  from "./endorse";
import { annualOf, riskOf } from "./pricing";
import s from "./fleets.module.css";
import type { FleetVehicle } from "./state";
import type { FleetView } from "./view";
import type { FleetGroup } from "./rules";
import { useFleet } from "./useFleet";
import { W } from "./words";

const CLASSES = ["saloon", "suv", "pickup", "van", "luxury",
  "sports"] as const;
const isYear = (n: number, max: number): boolean =>
  Number.isInteger(n) && n >= 1990 && n <= max;

/** "Add a vehicle": the form, the pro-rata figure before it is saved. */
export function AddVehicle(p: { open: boolean; onClose(): void;
  g: FleetGroup; view: FleetView }) {
  const { state, dispatch, book, today, stamp, readOnly } = useFleet();
  const toast = useToast();
  const v = p.view;
  const start = v.start ?? today;
  const end = v.end ?? today;
  const thisYear = Number(today.slice(0, 4));
  const [f, setF] = useState({ plate: "", make: "", model: "",
    year: String(thisYear), klass: "saloon", use: "business",
    reg: addDays(today, 365), on: defaultEffective(today, start, end) });
  const [value, setValue] = useState<Fils>(fils(8_500_000n));
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }):
    void => { setF({ ...f, [k]: e.target.value }); setError(null); };
  if (book === null || v.insurerId === null || v.policyId === null ||
    v.clientId === null) return null;
  const vehicle: FleetVehicle = { id: `bfv-${String(
    state.nextFleetEndorsement).padStart(3, "0")}`, plate: f.plate.trim(),
  make: f.make.trim(), model: f.model.trim(), year: Number(f.year),
  vehicleClass: f.klass, use: f.use as FleetVehicle["use"],
  valueFils: value, registrationExpiry: f.reg };
  const owner = book.clients.find((c) => c.id === v.clientId);
  const problem = (): string | null => {
    if (vehicle.plate === "" || vehicle.make === "" ||
      vehicle.model === "") return "Enter the plate, make and model.";
    if (!isYear(vehicle.year, thisYear + 1)) {
      return `Enter a year made from 1990 to ${thisYear + 1}.`;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.reg)) {
      return "Enter the registration end day as year-month-day.";
    }
    return effectiveProblem(f.on, start, end, today);
  };
  const priced = problem() === null ? annualOf(book, v.insurerId,
    riskOf(vehicle, owner?.emirate ?? "Dubai", vehicle.use), today) : null;
  const figures = priced === null || typeof priced === "string" ? null
    : fleetFigures("add", priced.annualFils, v.count, start, end, f.on);
  const save = (): void => {
    const why = problem() ?? (typeof priced === "string" ? priced : null);
    if (why !== null || figures === null) {
      setError(why ?? "Check the form."); return;
    }
    dispatch({ type: "broker-fleet-endorse", endorsement: fleetBody({
      kind: "add", groupKey: p.g.key, clientId: v.clientId!,
      policyId: v.policyId!, effectiveOn: f.on, vehicle, figures,
      stamp }) });
    toast.show(`${vehicle.plate} added to the fleet as an endorsement.`);
    p.onClose();
  };
  const scan = (): void => {
    setF({ ...f, plate: SAMPLE_CARD.plate, make: SAMPLE_CARD.make,
      model: SAMPLE_CARD.model, year: String(SAMPLE_CARD.year),
      klass: "suv" });
    setValue(SAMPLE_CARD.valueFils);
    setError(null);
  };
  const field = (id: string, label: string, el: React.ReactNode) => (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>{label}</label>{el}</div>);
  const text = (id: string, k: keyof typeof f, label: string) =>
    field(id, label, <input id={id} className={s.input} value={f[k]}
      onChange={set(k)} />);
  return (
    <Drawer open={p.open} onClose={p.onClose} title={W.addVehicle}>
      <div className={s.form}>
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={scan}>{W.scanSample}</button>
          <span className={s.note}>{W.scanDemo}</span>
        </div>
        {text("fl-plate", "plate", W.plateLabel)}
        {text("fl-make", "make", W.makeLabel)}
        {text("fl-model", "model", W.modelLabel)}
        {text("fl-year", "year", W.yearLabel)}
        {field("fl-class", W.classLabel, <select id="fl-class"
          className={s.input} value={f.klass} onChange={set("klass")}>
          {CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>)}
        <AedField label={W.valueLabel} value={value}
          onCommit={setValue} />
        {field("fl-use", W.useLabel, <select id="fl-use"
          className={s.input} value={f.use} onChange={set("use")}>
          <option value="business">{W.business}</option>
          <option value="private">{W.private}</option></select>)}
        {text("fl-reg", "reg", W.regLabel)}
        {text("fl-on", "on", W.effectiveLabel)}
        {figures !== null && (
          <p className={s.note} data-testid="fl-preview">
            {W.why}: <Money value={figures.totalFils} size="sm" /></p>)}
        {typeof priced === "string" && <p className={s.error}
          role="alert">{priced}</p>}
        {error !== null && <p className={s.error} role="alert">
          {error}</p>}
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={readOnly} onClick={save}>{W.save}</button>
        </div>
      </div>
    </Drawer>
  );
}
