import b from "../../ui/button.module.css";
import { LIABILITY_LIMITS } from "./source";
import { suggest, type Form } from "./form";
import { say } from "./words";
import s from "../health/health.module.css";

const aed = (n: number): string => n.toLocaleString("en-GB");

/** One cover: a tick, its help and (when ticked) its sum. */
function Cover(p: { id: string; label: string; help: string;
  on: boolean; sum: string; disabled?: string | undefined;
  onTick: (v: boolean) => void; onSum: (v: string) => void }) {
  return (
    <fieldset className={s["person"]} data-cover={p.id}>
      <label className={s["check"]}>
        <input type="checkbox" checked={p.on} disabled={p.disabled !==
          undefined} onChange={(e) => p.onTick(e.target.checked)} />
        <strong>{p.label}</strong></label>
      <p className={s["hint"]}>{p.disabled ?? p.help}</p>
      {p.on && (
        <label className={s["field"]}>{say("cover.sum")}
          <input inputMode="numeric" value={p.sum}
            onChange={(e) => p.onSum(e.target.value)} /></label>)}
    </fieldset>);
}

/** Step three: what to cover, and the sums. */
export function StepCover(p: { form: Form; problem: string | null;
  onChange: (f: Form) => void; onBack: () => void; onNext: () => void }) {
  const f = p.form;
  const sg = suggest(f);
  const owner = f.tenure === "owner" && f.dwelling === "villa";
  const why = f.tenure === "tenant" ? say("cover.buildingNo.tenant")
    : f.dwelling === "apartment" ? say("cover.buildingNo.apartment")
      : undefined;
  const tick = (k: "building" | "contents" | "belongings",
    sum: "buildingAed" | "contentsAed" | "belongingsAed", dflt: number,
    v: boolean): void => p.onChange({ ...f, [k]: v,
    [sum]: v && f[sum] === "" ? String(dflt) : f[sum] });
  return (
    <form className={s["form"]} noValidate onSubmit={(e) => {
      e.preventDefault();
      p.onNext();
    }}>
      <h2 className={s["h2"]}>{say("cover.title")}</h2>
      <p className={s["hint"]}>{say("cover.lede")}</p>
      <Cover id="building" label={say("cover.building")}
        help={`${say("cover.buildingHelp")} (AED ${aed(sg.building)})`}
        on={f.building && owner} sum={f.buildingAed} disabled={why}
        onTick={(v) => tick("building", "buildingAed", sg.building, v)}
        onSum={(v) => p.onChange({ ...f, buildingAed: v })} />
      <Cover id="contents" label={say("cover.contents")}
        help={`${say("cover.contentsHelp")} (AED ${aed(sg.contents)})`}
        on={f.contents} sum={f.contentsAed}
        onTick={(v) => tick("contents", "contentsAed", sg.contents, v)}
        onSum={(v) => p.onChange({ ...f, contentsAed: v })} />
      <Cover id="belongings" label={say("cover.belongings")}
        help={say("cover.belongingsHelp")} on={f.belongings}
        sum={f.belongingsAed}
        onTick={(v) => tick("belongings", "belongingsAed", 15000, v)}
        onSum={(v) => p.onChange({ ...f, belongingsAed: v })} />
      <div className={s["grid"]}>
        <label className={s["field"]}>{say("cover.helpers")}
          <select value={f.helpers} onChange={(e) => p.onChange({ ...f,
            helpers: e.target.value })}>
            {[0, 1, 2, 3, 4].map((n) => (
              <option key={n} value={String(n)}>{n}</option>))}
          </select>
          <span className={s["hint"]}>{say("cover.helpersHelp")}</span>
        </label>
        <label className={s["field"]}>{say("cover.liability")}
          <select value={f.liability} onChange={(e) => p.onChange({ ...f,
            liability: e.target.value })}>
            {LIABILITY_LIMITS.map((n) => (
              <option key={n} value={String(n)}>{n === 0
                ? say("cover.liability.0") : `AED ${aed(n)}`}</option>))}
          </select>
          <span className={s["hint"]}>{say("cover.liabilityHelp")}</span>
        </label>
      </div>
      <fieldset className={s["group"]}>
        <legend>{say("cover.optional")}</legend>
        <label className={s["check"]}>
          <input type="checkbox" checked={f.accidental && f.contents}
            disabled={!f.contents} onChange={(e) => p.onChange({ ...f,
              accidental: e.target.checked })} />
          {say("cover.accidental")}</label>
        <p className={s["hint"]}>{say("cover.accidentalHelp")}</p>
        <label className={s["check"]}>
          <input type="checkbox" checked={f.moreAccommodation}
            onChange={(e) => p.onChange({ ...f,
              moreAccommodation: e.target.checked })} />
          {say("cover.more")}</label>
        <p className={s["hint"]}>{say("cover.moreHelp")}</p>
      </fieldset>
      {p.problem !== null && (
        <p role="alert" className={s["error"]}>{p.problem}</p>)}
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={p.onBack}>{say("back")}</button>
        <button type="submit" className={`${b["btn"]} ${b["primary"]}`}>
          {say("next")}</button>
      </div>
    </form>);
}
