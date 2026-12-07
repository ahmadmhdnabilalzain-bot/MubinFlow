import { useState } from "react";
import { fils, type Fils } from "@payroll/engine";
import { AmountInput } from "../ui/AmountInput";
import s from "./bq.module.css";

/** Dirhams text ("12500" or "12500.50") to fils, else null. */
export function aedFromText(t: string): Fils | null {
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(t.trim());
  return m === null ? null
    : fils(BigInt(m[1]!) * 100n + BigInt((m[2] ?? "").padEnd(2, "0")));
}

/** Fils as the text an amount box starts from; "" for zero. */
export function aedText(f: Fils): string {
  if (f === 0n) return "";
  const whole = f / 100n;
  const rest = f % 100n;
  return rest === 0n ? String(whole)
    : `${whole}.${String(rest).padStart(2, "0")}`;
}

/** An amount box: hidden while amounts are hidden, commits good text. */
export function AedField(p: { label: string; value: Fils;
  onCommit: (f: Fils) => void; allowZero?: boolean }) {
  const [text, setText] = useState(aedText(p.value));
  const [shown, setShown] = useState(p.value);
  if (shown !== p.value) {
    setShown(p.value);
    if (aedFromText(text) !== p.value) setText(aedText(p.value));
  }
  return (
    <AmountInput className={s.field} label={p.label} value={text}
      onChange={(v) => {
        setText(v);
        const f = aedFromText(v);
        if (f !== null && (p.allowZero === true || f > 0n)) p.onCommit(f);
        else if (v.trim() === "" && p.allowZero === true) {
          p.onCommit(fils(0n));
        }
      }} />
  );
}

/** A whole-number box with a range; commits only a good number. */
export function NumField(p: { label: string; value: number; min: number;
  max: number; onCommit: (n: number) => void }) {
  const [text, setText] = useState(String(p.value));
  const [shown, setShown] = useState(p.value);
  if (shown !== p.value) {
    setShown(p.value);
    if (Number(text) !== p.value) setText(String(p.value));
  }
  return (
    <label className={s.field}>{p.label}
      <input type="text" inputMode="numeric" dir="ltr" value={text}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value.trim() !== "" && Number.isInteger(n) &&
            n >= p.min && n <= p.max) p.onCommit(n);
        }} /></label>
  );
}

export function SelectField<T extends string>(p: { label: string;
  value: T; options: readonly (readonly [T, string])[];
  onChange: (v: T) => void }) {
  return (
    <label className={s.field}>{p.label}
      <select value={p.value} aria-label={p.label}
        onChange={(e) => p.onChange(e.target.value as T)}>
        {p.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select></label>
  );
}
