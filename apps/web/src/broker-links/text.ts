import { SLOT_EMP } from "../crm/broker-seed";
import { staffNames } from "../demo/data/by-workforce";
import { formatDate } from "../i18n/format";
import type { Lang } from "../i18n/types";

/**
 * Plain words for values the broker pages used to show raw: a date as
 * "26 October 2026", a staff slot as the person's name, a count with
 * its noun. Pure; every page reads these, so a date or a name never
 * reads two ways. Dates go through the app's one date formatter.
 */

/** A civil date or a timestamp as "26 October 2026"; "" stays "". The
 * time of day is dropped (see `whenWords`). */
export function dayWords(iso: string, lang: Lang = "en"): string {
  return iso === "" ? "" : formatDate(iso.slice(0, 10), lang);
}

/** A timestamp as "26 October 2026, 08:06" (the clock time as written
 * in the record, in Dubai time). A bare date has no time to show. */
export function whenWords(iso: string, lang: Lang = "en"): string {
  const day = dayWords(iso, lang);
  const time = /[T ](\d{2}:\d{2})/.exec(iso)?.[1];
  return time === undefined ? day : `${day}, ${time}`;
}

/** "1 invoice", "2 invoices". */
export const countOf = (n: number, one: string, many: string): string =>
  `${n} ${n === 1 ? one : many}`;

/**
 * The person who holds a staff slot (PR-01, AH-01): the roster person
 * the slot's seat signs in as. A slot nobody holds reads as itself.
 */
export function staffName(slot: string): string {
  const emp = (SLOT_EMP as Readonly<Record<string, string>>)[slot];
  if (emp === undefined) return slot;
  const at = Number(emp.slice(4)) - 1;
  return staffNames()[at] ?? slot;
}

/** A sample document's title with the word "sample" in lower case:
 * "Emirates ID (SAMPLE)" reads "Emirates ID (sample)". */
export const plainTitle = (title: string): string =>
  title.replace(/\(SAMPLE\)/g, "(sample)");
