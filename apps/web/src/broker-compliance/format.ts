import { formatDate } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { SLOT_EMP } from "../broker-book/staff";
import { STAFF_SLOTS, type StaffSlot } from "./source";

/**
 * How the activity rows read to a person: dates in words, staff by
 * name, sentences that start with a capital. Pure; the page passes in
 * the language and the name lookup, so nothing here reads a clock.
 */

/** "2026-10-26T09:01" reads "26 October 2026, 09:01"; a date alone
 * reads "26 October 2026". Text that is not a date comes back as is. */
export function whenText(at: string, lang: Lang): string {
  const m = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/.exec(at);
  if (m === null) return at;
  const day = formatDate(m[1]!, lang);
  return m[2] === undefined ? day : `${day}, ${m[2]}`;
}

/** The first letter in capitals ("call recording" -> "Call recording"). */
export const capital = (s: string): string =>
  s === "" ? s : s.charAt(0).toUpperCase() + s.slice(1);

/** The staff slot a `who` value stands for: a slot ("AH-01") as is, or
 * a seat ("gm") as the first slot meant for it. */
function slotOf(who: string): StaffSlot | null {
  const bySlot = STAFF_SLOTS.find((x) => x.slot === who);
  if (bySlot !== undefined) return bySlot.slot;
  const bySeat = STAFF_SLOTS.find((x) => x.seat === who);
  return bySeat === undefined ? null : bySeat.slot;
}

/** A person's name for a staff slot or seat; the text itself when it
 * names no one the data set knows. `nameOfEmp` reads the roster. */
export function byName(who: string,
  nameOfEmp: (empId: string) => string): string {
  const slot = slotOf(who);
  if (slot === null) return who;
  const name = nameOfEmp(SLOT_EMP[slot]);
  return name === "" ? who : name;
}

/** "Emirates ID on file (sample)" for a sample copy; otherwise the
 * kind and the file's own title. The title is not repeated when it
 * only restates the kind. */
export function documentLine(kind: string, title: string): string {
  const sample = /\(sample\)/i.test(title);
  const bare = title.replace(/\s*\(sample\)\s*/i, "").trim();
  if (bare === "" || bare.toLowerCase() === kind.toLowerCase()) {
    return `${kind} on file${sample ? " (sample)" : ""}`;
  }
  return `${kind} on file: ${title}`;
}
