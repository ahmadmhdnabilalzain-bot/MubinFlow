/**
 * Calendar days as text ("YYYY-MM-DD"), worked out in whole numbers (no
 * clock, no Date): the day count since 1970-01-01 of a civil date and
 * back. Pure; the funnel reads the demo's day from its caller.
 */
const split = (d: string): [number, number, number] | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (m === null) return null;
  const y = Number(m[1]), mo = Number(m[2]), da = Number(m[3]);
  return mo >= 1 && mo <= 12 && da >= 1 && da <= 31 ? [y, mo, da] : null;
};

function toNum(y: number, m: number, d: number): number {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

function fromNum(n: number): string {
  const z = n + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) +
    Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) -
    Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
  const p = (x: number, w: number): string => String(x).padStart(w, "0");
  return `${p(y, 4)}-${p(m, 2)}-${p(d, 2)}`;
}

/** True for a real calendar day ("2026-02-30" is not one). */
export function isoValid(d: string): boolean {
  const p = split(d);
  return p !== null && fromNum(toNum(...p)) === d;
}

/** The day `n` days later (or earlier, when negative). */
export function addDays(d: string, n: number): string {
  const p = split(d);
  if (p === null) throw new RangeError("funnel: not a day");
  return fromNum(toNum(...p) + n);
}

/** The first working day after `d` (the Demo's weekend is Saturday and
 * Sunday), so a task "due the next working day" never lands on one. */
export function nextWorkingDay(d: string): string {
  let n = addDays(d, 1);
  for (let i = 0; i < 7; i += 1) {
    const p = split(n);
    const dow = p === null ? 1 : (((toNum(...p) + 4) % 7) + 7) % 7;
    if (dow !== 0 && dow !== 6) break;
    n = addDays(n, 1);
  }
  return n;
}
