/** Basis points as text: 7333 reads "73.3%". Whole arithmetic only. */
export function pctText(bps: number, signed = false): string {
  const abs = Math.abs(bps);
  const tenths = Math.trunc((abs + 5) / 10);
  const whole = Math.trunc(tenths / 10);
  const text = `${whole}.${tenths % 10}%`;
  return bps < 0 ? `−${text}` : signed && bps > 0 ? `+${text}` : text;
}
