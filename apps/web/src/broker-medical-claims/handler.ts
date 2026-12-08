import { SLOT_EMP } from "../broker-book/staff";
import { handlerWord } from "./words";

/**
 * Who handled a step, as a name. A staff slot (AH-02) is the person who
 * holds it, a roster id (emp-018, a step taken on the page) is that
 * person, and an outside party (the administrator) keeps its word.
 * `nameOf` is the roster lookup (broker-book `useBook().nameOf`, which
 * gives the id back when nobody has it).
 */
export function handlerName(who: string,
  nameOf: (emp: string) => string): string {
  const emp = (SLOT_EMP as Readonly<Record<string, string>>)[who];
  if (emp !== undefined) return nameOf(emp);
  const person = nameOf(who);
  return person === who ? handlerWord(who) : person;
}
