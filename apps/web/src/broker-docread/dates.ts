/**
 * Dates without the system clock. A civil date is `YYYY-MM-DD`; days
 * are counted from the civil calendar, so no time zone can move them.
 */
const MONTHS = ["january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december"];

const pad = (n: number): string => String(n).padStart(2, "0");

/** Days since 1970-01-01 of a valid ISO date (civil-from-days). */
export function dayNumber(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

export const daysBetween = (from: string, to: string): number =>
  dayNumber(to) - dayNumber(from);

const valid = (y: number, m: number, d: number): boolean => {
  if (m < 1 || m > 12 || d < 1 || y < 1900 || y > 2200) return false;
  const last = [31, y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29
    : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]!;
  return d <= last;
};

/** "3 March 2026", "3 Mar 2026", "03/03/2026", "2026-03-03" to ISO. */
export function toIso(text: string): string | null {
  const t = text.trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (m !== null) return valid(+m[1]!, +m[2]!, +m[3]!)
    ? `${m[1]}-${m[2]}-${m[3]}` : null;
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t);
  if (m !== null) return valid(+m[3]!, +m[2]!, +m[1]!)
    ? `${m[3]}-${pad(+m[2]!)}-${pad(+m[1]!)}` : null;
  m = /^(\d{1,2})\s+([A-Za-z]+)\.?,?\s+(\d{4})$/.exec(t);
  if (m !== null) {
    const name = m[2]!.toLowerCase();
    const i = MONTHS.findIndex((x) => x === name ||
      (name.length >= 3 && x.startsWith(name)));
    return i >= 0 && valid(+m[3]!, i + 1, +m[1]!)
      ? `${m[3]}-${pad(i + 1)}-${pad(+m[1]!)}` : null;
  }
  return null;
}

/** ISO to "3 March 2026" (English only: the notes are English). */
export function words(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const name = MONTHS[m - 1]!;
  return `${d} ${name[0]!.toUpperCase()}${name.slice(1)} ${y}`;
}

/** Whole years between a birth date and a day. */
export function ageOn(dob: string, day: string): number {
  const [by, bm, bd] = dob.split("-").map(Number) as [number, number, number];
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}

/** The ISO date n days after another. */
export function plusDays(iso: string, n: number): string {
  const z = dayNumber(iso) + n + 719468;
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
  return `${y}-${pad(m)}-${pad(d)}`;
}
