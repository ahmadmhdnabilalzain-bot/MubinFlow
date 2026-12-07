/**
 * Per-workforce content tables (broker edition, DB1).
 *
 * A workforce changes only the WORDS on fixed keys; prose keyed by
 * those keys (job profiles, duties, daily tasks, goals, skills) is
 * shipped bank prose. This registry lets a workforce supply its own
 * table for a key, with the shipped table as the fallback, so the
 * bank, insurer and construction seeds need no edit.
 *
 * This file imports nothing, so area files and workforce.ts can both
 * import it without a cycle. Read tables with `content()` from
 * workforce.ts, never from here.
 */
const TABLES = new Map<string, Map<string, unknown>>();

/** Register `table` for `key` under the workforce `id`. A second
 * registration of the same id and key is a mistake and throws, so two
 * area files can never silently overwrite each other. */
export function registerContent(id: string, key: string,
  table: unknown): void {
  let own = TABLES.get(id);
  if (own === undefined) { own = new Map(); TABLES.set(id, own); }
  if (own.has(key)) throw new Error(`DEMO_CONTENT_TWICE: ${id}/${key}`);
  own.set(key, table);
}

/** The table registered for `id` and `key`, or undefined. */
export function registeredContent(id: string, key: string): unknown {
  return TABLES.get(id)?.get(key);
}

/** The keys registered for `id`, sorted (for tests and the report). */
export function registeredKeys(id: string): string[] {
  return [...(TABLES.get(id)?.keys() ?? [])].sort();
}
