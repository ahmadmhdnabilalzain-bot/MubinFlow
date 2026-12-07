import { activeWorkforce } from "@payroll/demo-data/workforce";

export { content, deptLabel, Term, term }
  from "@payroll/demo-data/workforce";

/**
 * App-side seeds that read differently for the broker (broker edition,
 * DB8). The bank's seed object is never edited: the broker's own lives
 * in a `*-broker.ts` file beside it, and `byWorkforce` picks one when
 * the data is READ, because the tenant (and so the workforce) is chosen
 * after the modules load.
 */

/** The active workforce's staff names, in roster order (emp-001 first). */
export const staffNames = (): readonly string[] =>
  activeWorkforce().seed.staff.map((x) => x.name);

/** True while the insurance broker's workforce is the active one. */
export const isBrokerNow = (): boolean =>
  activeWorkforce().seed.id === "broker";

/**
 * A read-only list that is the bank's list, or the broker's while the
 * broker workforce is active. It keeps the shipped export's name and
 * type, so every importer (and every existing test) keeps working: it
 * is a Proxy over an empty array that answers each read from the list
 * in force. `broker` is built once, on first read.
 */
export function byWorkforce<T>(bank: readonly T[],
  broker: () => readonly T[]): readonly T[] {
  let built: readonly T[] | undefined;
  const inForce = (): readonly T[] => {
    if (!isBrokerNow()) return bank;
    built ??= broker();
    return built;
  };
  return new Proxy([] as T[], {
    get: (_, key) => Reflect.get(inForce(), key),
    has: (_, key) => Reflect.has(inForce(), key),
    ownKeys: () => Reflect.ownKeys(inForce()),
    getOwnPropertyDescriptor: (_, key) => {
      const d = Reflect.getOwnPropertyDescriptor(inForce(), key);
      // A Proxy may not call an index configurable-false that its
      // target lacks; `length` is the one key the target really has.
      return d === undefined || key === "length" ? d
        : { ...d, configurable: true };
    },
  });
}
