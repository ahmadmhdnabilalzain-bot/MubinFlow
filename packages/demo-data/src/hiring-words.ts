import { content } from "./workforce";

/**
 * Hiring wording that a workforce may replace (broker edition, DB3).
 *
 * `hiringWord(id, shipped)` returns the active workforce's text for
 * `id` (registered by broker-content/hiring.ts), else `shipped`, the
 * bank's text exactly as it was. Call it where the text is built, never
 * at module load: the workforce is chosen after the modules load.
 *
 * Ids name the place the text belongs to, for example
 * "seat.req-002", "cand.cand-004.i2" or "title.gm". Keep them unique.
 */
export const HIRING_WORDS = "hiring.words";
export const HIRING_DEVPLAN = "hiring.devplan";

type WordTable = Readonly<Record<string, string>>;

export function hiringWord(id: string, shipped: string): string {
  const table = content<WordTable>(HIRING_WORDS, {});
  return Object.hasOwn(table, id) ? table[id]! : shipped;
}

/** A whole table for a key (duties, skills and the like), or shipped. */
export function hiringTable<T>(key: string, shipped: T): T {
  return content<T>(key, shipped);
}
