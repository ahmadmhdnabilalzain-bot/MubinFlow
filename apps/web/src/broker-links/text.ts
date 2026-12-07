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

/** A staff slot to the roster number (emp-0NN) of the person whose seat
 * holds it: the same people the sales desk lists as owners (a test in
 * broker-links.test.ts keeps the two maps equal). */
export const SLOT_ROSTER: Readonly<Record<string, number>> = {
  "PB-01": 1, "SM-01": 16, "PR-01": 17, "PR-02": 17, "PR-03": 16,
  "AH-01": 17, "AH-02": 16, "BO-01": 26, "BO-02": 27 };

/**
 * The person who holds a staff slot (PR-01, AH-01): the roster person
 * the slot's seat signs in as. A slot nobody holds reads as itself.
 */
export function staffName(slot: string): string {
  const no = SLOT_ROSTER[slot];
  return no === undefined ? slot : staffNames()[no - 1] ?? slot;
}

/** A sample document's title with the word "sample" in lower case:
 * "Emirates ID (SAMPLE)" reads "Emirates ID (sample)". */
export const plainTitle = (title: string): string =>
  title.replace(/\(SAMPLE\)/g, "(sample)");
