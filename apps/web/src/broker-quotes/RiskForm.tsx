import {
  AGE_BANDS, MOTOR_USES, VEHICLE_CLASSES, type AgeBand, type MedicalRisk,
  type MotorRisk,
} from "../quotebuilder";
import { BROKER_EMIRATES } from "./adapter";
import { AedField, NumField, SelectField } from "./fields";
import { SAMPLE_CARD, bandOf } from "./risk";
import type { Vehicle } from "./source";
import {
  CLASS_WORD, COVER_WORD, EMIRATE_WORD, USE_WORD, W,
} from "./words";
import { DocumentUpload } from "../broker-docread/DocumentUpload";
import type { BrokerReading } from "../broker-docread/types";
import b from "../ui/button.module.css";
import s from "./bq.module.css";
import { classOf } from "./adapter";

const EMIRATES = BROKER_EMIRATES.map((e) =>
  [e, EMIRATE_WORD[e] ?? e] as const);

/** The vehicle and driver: from the record, a scanned card, or typed. */
export function MotorForm(p: { risk: MotorRisk;
  vehicles: readonly Vehicle[]; onChange: (r: MotorRisk) => void;
  onVehicle: (v: Vehicle) => void; thisYear: number }) {
  const { risk: r } = p;
  const set = (x: Partial<MotorRisk>): void => p.onChange({ ...r, ...x });
  /** What a read registration card tells the form: year and emirate. */
  const fromCard = (c: BrokerReading): void => {
    const year = Number(c.fields["year"]);
    const at = EMIRATES.find(([, word]) => word.toLowerCase() ===
      (c.fields["emirate"] ?? "").trim().toLowerCase());
    set({ ...(Number.isInteger(year) && year >= 1990 ? { year } : {}),
      ...(at === undefined ? {} : { emirate: at[0] }) });
  };
  return (
    <div className={s.stack}>
      {p.vehicles.length > 0 && (
        <div className={s.bar} role="group" aria-label={W.clientsVehicles}>
          {p.vehicles.map((v) => (
            <button key={v.id} type="button" className={s.chip}
              onClick={() => p.onVehicle(v)}>
              {v.make} {v.model} {v.year}, {v.plate}</button>))}
        </div>)}
      <div className={s.bar}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => set({ vehicleClass: SAMPLE_CARD.vehicleClass,
            year: SAMPLE_CARD.year, valueFils: SAMPLE_CARD.valueFils })}>
          {W.scanSample}</button>
        <span className={s.muted}>{W.scanDemo}</span>
      </div>
      <DocumentUpload kind="registration_card" onRead={(c) => {
        if (c.kind === "registration_card") fromCard(c);
      }} />
      <div className={s.grid}>
        <SelectField label={W.cover} value={r.cover}
          options={[["comprehensive", COVER_WORD.comprehensive],
            ["third_party", COVER_WORD.third_party]]}
          onChange={(cover) => set({ cover })} />
        <SelectField label={W.vehicleType} value={r.vehicleClass}
          options={VEHICLE_CLASSES.map((c) =>
            [c, CLASS_WORD[c] ?? c] as const)}
          onChange={(vehicleClass) => set({ vehicleClass })} />
        <AedField label={W.vehicleValue} value={r.valueFils}
          onCommit={(valueFils) => set({ valueFils })} />
        <NumField label={W.yearMade} value={r.year} min={1990}
          max={p.thisYear + 1} onCommit={(year) => set({ year })} />
        <SelectField label={W.use} value={r.use}
          options={MOTOR_USES.map((u) => [u, USE_WORD[u]] as const)}
          onChange={(use) => set({ use })} />
        <NumField label={W.driversAge} value={r.driverAge} min={17}
          max={99} onCommit={(driverAge) => set({ driverAge })} />
        <NumField label={W.yearsNoClaim} value={r.yearsNoClaim}
          min={0} max={40}
          onCommit={(yearsNoClaim) => set({ yearsNoClaim })} />
        <SelectField label={W.registeredIn} value={r.emirate}
          options={EMIRATES}
          onChange={(emirate) => set({ emirate })} />
      </div>
    </div>
  );
}

export const vehicleRisk = (v: Vehicle, r: MotorRisk): MotorRisk =>
  ({ ...r, vehicleClass: classOf(v.class), valueFils: v.valueFils,
    year: v.year, use: v.use });

/** The people to cover, by age band, with a plus and a minus each. */
export function MedicalForm(p: { risk: MedicalRisk;
  onChange: (r: MedicalRisk) => void; onLoad: (() => void) | null;
  loadLabel: string }) {
  const { risk: r } = p;
  const count = (b: AgeBand): number =>
    r.members.filter((m) => m.ageBand === b).length;
  const add = (band: AgeBand): void => p.onChange({ ...r, members: [
    ...r.members, { ageBand: band,
      relation: r.kind === "group" ? "employee" : "dependant" }] });
  const less = (band: AgeBand): void => {
    const at = r.members.map((m) => m.ageBand).lastIndexOf(band);
    if (at >= 0) p.onChange({ ...r,
      members: r.members.filter((_, i) => i !== at) });
  };
  return (
    <div className={s.stack}>
      <div className={s.bar}>
        <SelectField label={W.coverSoldIn} value={r.emirate}
          options={EMIRATES}
          onChange={(emirate) => p.onChange({ ...r, emirate })} />
        {p.onLoad !== null && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={p.onLoad}>{p.loadLabel}</button>)}
      </div>
      <p className={s.muted}>
        {W.peopleToCover(r.members.length, r.kind === "group")}</p>
      <div className={s.grid}>
        {AGE_BANDS.map((band) => (
          <div key={band} className={s.band}>
            <span>{W.age(band)}</span>
            <span className={s.bar}>
              <button type="button" className={s.step}
                aria-label={`One fewer aged ${band}`}
                onClick={() => less(band)}>-</button>
              <strong aria-label={`${count(band)} aged ${band}`}>
                {count(band)}</strong>
              <button type="button" className={s.step}
                aria-label={`One more aged ${band}`}
                onClick={() => add(band)}>+</button>
            </span>
          </div>))}
      </div>
    </div>
  );
}

export { bandOf };
