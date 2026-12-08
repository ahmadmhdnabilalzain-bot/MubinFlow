import b from "../ui/button.module.css";
import { BUILDINGS_OF, emptyLocation, type LocationForm,
  type PropertyForm } from "./form";
import { Check, Pick, Text } from "./Parts";
import { BUILDING_NAME, CONSTRUCTION_NAME, say, W } from "./words";
import { CONSTRUCTIONS, EMIRATES, SUM_KEYS, type CivilDefence,
  type SumKey } from "./types";
import s from "./property.module.css";

const SUM_LABEL: Record<SumKey, string> = { building: W.sumBuilding,
  contents: W.sumContents, fitOut: W.sumFitOut, stock: W.sumStock,
  machinery: W.sumMachinery };

const CIVIL_NAME: Record<CivilDefence, string> = { valid: W.civilValid,
  expired: W.civilExpired, none: W.civilNone };

/** The locations of a request: where, how built, how protected and the
 * sums insured at each. Controlled: the form lives in the page. */
export function LocationsEditor(p: { form: PropertyForm;
  set: (f: PropertyForm) => void }) {
  const { form } = p;
  const at = (i: number, patch: Partial<LocationForm>): void => p.set({
    ...form, locations: form.locations.map((l, n) => n === i
      ? { ...l, ...patch } : l) });
  const nextN = form.locations.length + 1;
  return (
    <fieldset className={s["group"]} data-testid="locations">
      <legend>{W.locations}</legend>
      {form.locations.map((l, i) => (
        <div key={l.id} className={s["card"]} data-testid="location">
          <div className={s["cardHead"]}>
            <span className={s["name"]}>{say("location", { n: i + 1 })}
            </span>
            {form.locations.length > 1 && (
              <button type="button"
                className={`${b["btn"]} ${b["quiet"]}`}
                onClick={() => p.set({ ...form, locations:
                  form.locations.filter((_x, n) => n !== i) })}>
                {W.removeLocation}</button>)}
          </div>
          <div className={s["two"]}>
            <Text label={W.locName} value={l.label} id={`loc-name-${i}`}
              onChange={(v) => at(i, { label: v })} />
            <Text label={W.locArea} value={l.area} id={`loc-area-${i}`}
              onChange={(v) => at(i, { area: v })} />
            <Pick label={W.locEmirate} value={l.emirate} options={EMIRATES}
              name={(v) => v} onChange={(v) => at(i, { emirate: v })} />
            <Pick label={W.locBuilding} value={l.building}
              options={BUILDINGS_OF[form.line]}
              name={(v) => BUILDING_NAME[v]}
              onChange={(v) => at(i, { building: v })} />
            <Pick label={W.locConstruction} value={l.construction}
              options={CONSTRUCTIONS} name={(v) => CONSTRUCTION_NAME[v]}
              onChange={(v) => at(i, { construction: v })} />
            <Pick label={W.civil} value={l.civilDefence}
              options={["valid", "expired", "none"] as const}
              name={(v) => CIVIL_NAME[v]} id={`loc-civil-${i}`}
              onChange={(v) => at(i, { civilDefence: v })} />
          </div>
          <div className={s["row"]}>
            <Check label={W.sprinklers} checked={l.sprinklers}
              onChange={(v) => at(i, { sprinklers: v })} />
            <Check label={W.alarms} checked={l.alarms}
              onChange={(v) => at(i, { alarms: v })} />
          </div>
          <p className={s["sub"]}>{W.sums}</p>
          <div className={s["three"]}>
            {SUM_KEYS.map((k) => (
              <Text key={k} label={SUM_LABEL[k]} inputMode="numeric"
                value={l[`${k}$`]} id={`loc-${k}-${i}`}
                onChange={(v) => at(i, { [`${k}$`]: v })} />))}
          </div>
        </div>))}
      <div className={s["row"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={() => p.set({ ...form, locations: [...form.locations,
            emptyLocation(nextN, form.line)] })}>{W.addLocation}
        </button>
      </div>
    </fieldset>);
}
