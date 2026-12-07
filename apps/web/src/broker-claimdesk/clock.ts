/* The claims desk's own clock helpers. Instants are kept as text
   ("YYYY-MM-DDTHH:MM", demo time in Dubai, +04:00) so the story stays
   plain data; timers work in epoch milliseconds. No Date object is
   used: the day arithmetic is the data set's (broker/dates). */
import { toDays, fromDays } from "@payroll/demo-data/broker/dates";

const MIN_MS = 60_000;
const DAY_MS = 86_400_000;
/** Dubai is four hours ahead of UTC all year. */
const OFFSET_MS = 4 * 3_600_000;

/** The demo's hour on its day: late enough that every instant the
 * data set stamps on the day is already in the past. */
export const DESK_HOUR = "17:00";

const two = (n: number): string => String(n).padStart(2, "0");

/** "YYYY-MM-DDTHH:MM" to epoch milliseconds. */
export function instantMs(iso: string): number {
  const day = toDays(iso.slice(0, 10));
  const h = Number(iso.slice(11, 13));
  const m = Number(iso.slice(14, 16));
  if (!Number.isFinite(h) || !Number.isFinite(m)) {
    throw new Error(`Not an instant: ${iso}`);
  }
  return day * DAY_MS + h * 3_600_000 + m * MIN_MS - OFFSET_MS;
}

/** Epoch milliseconds to "YYYY-MM-DDTHH:MM" (minutes, rounded down). */
export function msToInstant(ms: number): string {
  const local = ms + OFFSET_MS;
  const day = Math.floor(local / DAY_MS);
  const rest = local - day * DAY_MS;
  const h = Math.floor(rest / 3_600_000);
  const m = Math.floor((rest - h * 3_600_000) / MIN_MS);
  return `${fromDays(day)}T${two(h)}:${two(m)}`;
}

/**
 * The desk's "now": the demo's day at DESK_HOUR, and the time this
 * visit has been open since (the page's own timer, as the rest of the
 * demo does). `visitMs` is passed in so tests fix it.
 */
export function deskNow(today: string, visitMs: number): number {
  return instantMs(`${today}T${DESK_HOUR}`) + Math.max(0, visitMs);
}

/** "27 Oct, 09:41" parts: the date text and the time text. */
export function instantParts(iso: string): { date: string; time: string } {
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}
