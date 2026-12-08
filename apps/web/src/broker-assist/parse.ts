import type { Emirate, Specialty } from "./source";
import type { Place } from "./types";

/**
 * Words to an intent, with no model: a question is lower-cased and
 * stripped of punctuation, then each intent's phrases are looked for at
 * the start of a word. The intent with the most matched words wins; a
 * tie goes to the earlier rule. Pure, so every phrasing is testable.
 */
export const norm = (q: string): string =>
  ` ${q.toLowerCase().replace(/[^a-z0-9\s'-]/g, " ")
    .replace(/\s+/g, " ").trim()} `;

const has = (words: string, phrase: string): boolean =>
  words.includes(` ${phrase}`);

/** Matched words of the best phrase (0 when none). */
export function score(words: string, phrases: readonly string[]): number {
  let best = 0;
  for (const p of phrases) {
    if (has(words, p)) best = Math.max(best, p.split(" ").length);
  }
  return best;
}

export interface IntentRule { id: string; phrases: readonly string[] }

export function pick(q: string, rules: readonly IntentRule[]): string | null {
  const words = norm(q);
  let top: { id: string; n: number } | null = null;
  for (const r of rules) {
    const n = score(words, r.phrases);
    if (n > 0 && (top === null || n > top.n)) top = { id: r.id, n };
  }
  return top?.id ?? null;
}

const EMIRATE_WORDS: ReadonlyArray<[string, Emirate]> = [
  ["dubai", "Dubai"], ["abu dhabi", "Abu Dhabi"], ["sharjah", "Sharjah"]];

export function emirateIn(q: string): Emirate | undefined {
  const w = norm(q);
  return EMIRATE_WORDS.find(([k]) => has(w, k))?.[1];
}

const SPECIALTY_WORDS: ReadonlyArray<[string, Specialty]> = [
  ["paediatric", "paediatrics"], ["pediatric", "paediatrics"],
  ["children", "paediatrics"], ["child doctor", "paediatrics"],
  ["maternity", "maternity"], ["pregnan", "maternity"],
  ["cardio", "cardiology"], ["heart", "cardiology"],
  ["dental", "dental"], ["dentist", "dental"], ["teeth", "dental"],
  ["optical", "optical"], ["eye", "optical"], ["glasses", "optical"],
  ["orthop", "orthopaedics"], ["bone", "orthopaedics"],
  ["dermat", "dermatology"], ["skin", "dermatology"],
  ["general", "general"], ["gp", "general"]];

export function specialtyIn(q: string): Specialty | undefined {
  const w = norm(q);
  return SPECIALTY_WORDS.find(([k]) => has(w, k))?.[1];
}

export function placeIn(q: string): Place | undefined {
  const w = norm(q);
  if (has(w, "hospital")) return "hospital";
  if (has(w, "clinic")) return "clinic";
  if (has(w, "pharmac")) return "pharmacy";
  return undefined;
}

/** "15", "30", "45" days in a question; 30 when none is named. */
export function daysIn(q: string): 15 | 30 | 45 {
  const m = /\b(15|30|45)\b/.exec(q);
  return m === null ? 30 : (Number(m[1]) as 15 | 30 | 45);
}

/** A client of the book named in the question (longest name wins). */
export function nameIn(q: string, names: readonly { id: string;
  name: string }[]): { id: string; name: string } | undefined {
  const w = norm(q);
  const first = (n: string): string => n.toLowerCase().split(" ")[0] ?? "";
  const full = names.filter((n) => has(w, n.name.toLowerCase()));
  if (full.length > 0) {
    return full.sort((a, b) => b.name.length - a.name.length)[0];
  }
  const one = names.filter((n) => first(n.name).length > 3 &&
    has(w, first(n.name)));
  return one.length === 1 ? one[0] : undefined;
}

/** The care words of the network page's filter, one set for both. */
export { SPECIALTY_WORD as SPECIALTY_LABEL } from "../broker-portal/network";

/** "Try another emirate", or a bare "those" follow-up. */
export const anotherEmirate = (q: string): boolean =>
  norm(q).includes(" another emirate");
export const ofThose = (q: string): boolean =>
  /\b(those|them|these|that list)\b/i.test(q);

/** The client of the book named in the question, other than `own`:
 * a person by full name, a company by its first word ("Dunes"). */
export function otherNamed(q: string, own: string,
  names: readonly { id: string; name: string; company: boolean }[]):
  boolean {
  const w = norm(q);
  return names.some((n) => n.id !== own && (has(w, n.name.toLowerCase())
    || (n.company && firstWord(n.name).length > 3 &&
      has(w, firstWord(n.name)))));
}

const firstWord = (n: string): string => n.toLowerCase().split(" ")[0] ?? "";
