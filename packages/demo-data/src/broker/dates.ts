import type { IsoDate } from "./types";

/**
 * Calendar arithmetic on ISO dates without a clock: whole days since
 * 1970-01-01 (the civil-days algorithm). Pure; no Date object.
 */
export function toDays(iso: IsoDate): number {
  const y0 = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7));
  const d = Number(iso.slice(8, 10));
  const y = m <= 2 ? y0 - 1 : y0;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

const two = (n: number): string => String(n).padStart(2, "0");

export function fromDays(days: number): IsoDate {
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524)
      - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4)
    - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
  return `${y}-${two(m)}-${two(d)}`;
}

export const addDays = (iso: IsoDate, n: number): IsoDate =>
  fromDays(toDays(iso) + n);

/** Whole days from `a` to `b` (positive when `b` is later). */
export const diffDays = (a: IsoDate, b: IsoDate): number =>
  toDays(b) - toDays(a);

/** Same day one year on (29 February falls back to 28 February). */
export function addYears(iso: IsoDate, n: number): IsoDate {
  const y = Number(iso.slice(0, 4)) + n;
  const md = iso.slice(5);
  return `${y}-${md === "02-29" ? "02-28" : md}`;
}

/** The last day of cover for a policy year that starts on `start`. */
export const yearEnd = (start: IsoDate): IsoDate =>
  addDays(addYears(start, 1), -1);

export const monthOf = (iso: IsoDate): string => iso.slice(0, 7);

/** Whole years from `dob` to `on`. */
export function ageOn(dob: IsoDate, on: IsoDate): number {
  const y = Number(on.slice(0, 4)) - Number(dob.slice(0, 4));
  return on.slice(5) < dob.slice(5) ? y - 1 : y;
}

export const at = (iso: IsoDate, hhmm: string): string =>
  `${iso}T${hhmm}`;

const minutesOf = (stamp: string): number =>
  toDays(stamp.slice(0, 10)) * 1440 + Number(stamp.slice(11, 13)) * 60
  + Number(stamp.slice(14, 16));

/** Whole hours from `a` to `b` ("YYYY-MM-DDTHH:MM"), rounded down. */
export const hoursBetween = (a: string, b: string): number =>
  Math.floor((minutesOf(b) - minutesOf(a)) / 60);

/** `stamp` moved by a whole number of hours (negative goes back). */
export function shiftHours(stamp: string, hours: number): string {
  const m = minutesOf(stamp) + hours * 60;
  const day = Math.floor(m / 1440);
  const rest = m - day * 1440;
  return `${fromDays(day)}T${two(Math.floor(rest / 60))}:${two(rest % 60)}`;
}
