import type { ReactNode } from "react";
import { DayInput } from "../broker-docread/DayInput";
import s from "./funnel.module.css";

/**
 * Small form parts of the journey: a labelled input or select with its
 * message under it, and a tick box. Every control is 44 px to press
 * (funnel.module.css); a wrong answer is named under its field.
 */
export function Field(p: { label: string; name: string; value: string;
  onChange(v: string): void; error?: string | undefined;
  help?: string | undefined; type?: string; inputMode?:
  "numeric" | "tel" | "email" | "text"; autoComplete?: string }) {
  const id = `f-${p.name}`;
  return (
    <label className={s["field"]} htmlFor={id}>{p.label}
      {p.type === "date" ? (
        <DayInput id={id} name={p.name} value={p.value}
          invalid={p.error !== undefined} hintClass={s["help"]}
          describedBy={p.error !== undefined ? `${id}-e`
            : p.help !== undefined ? `${id}-h` : undefined}
          onChange={p.onChange} />) : (
        <input id={id} name={p.name} type={p.type ?? "text"}
          inputMode={p.inputMode} autoComplete={p.autoComplete}
          value={p.value} aria-invalid={p.error !== undefined}
          aria-describedby={p.error !== undefined ? `${id}-e`
            : p.help !== undefined ? `${id}-h` : undefined}
          onChange={(e) => p.onChange(e.target.value)} />)}
      {p.help !== undefined && p.error === undefined && (
        <span id={`${id}-h`} className={s["help"]}>{p.help}</span>)}
      {p.error !== undefined && (
        <span id={`${id}-e`} role="alert" className={s["error"]}>
          {p.error}</span>)}
    </label>);
}

export function Pick(p: { label: string; name: string; value: string;
  options: readonly { value: string; label: string }[];
  onChange(v: string): void }) {
  const id = `f-${p.name}`;
  return (
    <label className={s["field"]} htmlFor={id}>{p.label}
      <select id={id} name={p.name} value={p.value}
        onChange={(e) => p.onChange(e.target.value)}>
        {p.options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>))}
      </select>
    </label>);
}

export function Tick(p: { label: ReactNode; checked: boolean;
  onChange(v: boolean): void; name?: string }) {
  return (
    <label className={s["check"]}>
      <input type="checkbox" name={p.name} checked={p.checked}
        onChange={(e) => p.onChange(e.target.checked)} />
      <span>{p.label}</span>
    </label>);
}
