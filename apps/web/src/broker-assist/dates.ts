import { formatDate } from "../i18n/format";

/**
 * Dates in an answer, in the app's own words: "11 October 2027" (the
 * shared date helper the pages use), never "2027-10-11". Pure.
 */
export const day = (iso: string): string => formatDate(iso, "en");

/** "in 349 days", "today", "3 days ago". */
export function inDays(n: number): string {
  if (n === 0) return "today";
  const a = Math.abs(n);
  const unit = a === 1 ? "day" : "days";
  return n > 0 ? `in ${a} ${unit}` : `${a} ${unit} ago`;
}

/** "11 October 2027, in 349 days". */
export const dayAndDays = (iso: string, n: number): string =>
  `${day(iso)}, ${inDays(n)}`;
