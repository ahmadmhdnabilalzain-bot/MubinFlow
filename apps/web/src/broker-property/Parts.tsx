import type { ChangeEvent, ReactNode } from "react";
import s from "./property.module.css";

/** A labelled field; the control goes inside the label. */
export function Field(p: { label: string; children: ReactNode }) {
  return <label className={s["field"]}>{p.label}{p.children}</label>;
}

export function Text(p: { label: string; value: string;
  onChange: (v: string) => void; type?: string; inputMode?:
  "numeric" | "decimal" | "text"; id?: string }) {
  return (
    <Field label={p.label}>
      <input type={p.type ?? "text"} value={p.value}
        inputMode={p.inputMode} data-testid={p.id}
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          p.onChange(e.target.value)} />
    </Field>);
}

export function Pick<T extends string>(p: { label: string; value: T;
  options: readonly T[]; name: (v: T) => string;
  onChange: (v: T) => void; id?: string }) {
  return (
    <Field label={p.label}>
      <select value={p.value} data-testid={p.id}
        onChange={(e) => p.onChange(e.target.value as T)}>
        {p.options.map((o) => <option key={o} value={o}>
          {p.name(o)}</option>)}
      </select>
    </Field>);
}

export function Check(p: { label: string; checked: boolean;
  onChange: (v: boolean) => void; id?: string }) {
  return (
    <label className={s["check"]}>
      <input type="checkbox" checked={p.checked} data-testid={p.id}
        onChange={(e) => p.onChange(e.target.checked)} />
      {p.label}
    </label>);
}
