import { useState } from "react";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { defaultEffective, effectiveProblem, fleetBody, fleetFigures }
  from "./endorse";
import { rowAnnual } from "./pricing";
import s from "./fleets.module.css";
import type { FleetView } from "./view";
import type { FleetGroup } from "./rules";
import { useFleet } from "./useFleet";
import { W } from "./words";

/** "Remove a vehicle": choose it, give the day, see the credit. */
export function RemoveVehicle(p: { open: boolean; onClose(): void;
  g: FleetGroup; view: FleetView }) {
  const { dispatch, book, today, stamp, readOnly } = useFleet();
  const toast = useToast();
  const v = p.view;
  const start = v.start ?? today;
  const end = v.end ?? today;
  const [id, setId] = useState("");
  const [on, setOn] = useState(defaultEffective(today, start, end));
  const [error, setError] = useState<string | null>(null);
  if (book === null || v.insurerId === null || v.policyId === null ||
    v.clientId === null) return null;
  const row = v.rows.find((r) => r.id === id);
  const problem = row === undefined ? "Choose the vehicle to remove."
    : effectiveProblem(on, start, end, today);
  const priced = row === undefined || problem !== null ? null
    : rowAnnual(book, row, v.insurerId, today);
  const figures = priced === null || typeof priced === "string" ? null
    : fleetFigures("remove", priced.annualFils, v.count, start, end, on);
  const save = (): void => {
    if (row === undefined || figures === null) {
      setError(problem ?? (typeof priced === "string" ? priced
        : "Check the form.")); return;
    }
    dispatch({ type: "broker-fleet-endorse", endorsement: fleetBody({
      kind: "remove", groupKey: p.g.key, clientId: v.clientId!,
      policyId: row.policyId ?? v.policyId!, effectiveOn: on,
      vehicle: row.vehicle, figures, stamp }) });
    toast.show(`${row.plate} removed from the fleet as an endorsement.`);
    setId("");
    p.onClose();
  };
  return (
    <Drawer open={p.open} onClose={p.onClose} title={W.removeVehicle}>
      <div className={s.form}>
        <div className={s.field}>
          <label className={s.label} htmlFor="fl-who">
            {W.chooseVehicle}</label>
          <select id="fl-who" className={s.input} value={id}
            onChange={(e) => { setId(e.target.value); setError(null); }}>
            <option value="">-</option>
            {v.rows.map((r) => <option key={r.id} value={r.id}>
              {r.plate}, {r.label}</option>)}
          </select>
        </div>
        <div className={s.field}>
          <label className={s.label} htmlFor="fl-off">
            {W.effectiveLabel}</label>
          <input id="fl-off" className={s.input} value={on}
            onChange={(e) => { setOn(e.target.value); setError(null); }} />
        </div>
        {figures !== null && (
          <p className={s.note} data-testid="fl-credit">
            {W.creditNote} <Money value={figures.totalFils}
              size="sm" /></p>)}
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
