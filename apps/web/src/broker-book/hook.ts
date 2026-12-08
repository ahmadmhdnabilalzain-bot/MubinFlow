import { useCallback, useMemo } from "react";
import type { BrokerBook } from "../broker-clients/source";
import { isBrokerCompany } from "../broker-client/viewer";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { mayAssign } from "./assign";
import { inMyBook, refusalFor, scopeBook, withStaffing, type Book,
  type Owned, type Staffing } from "./rule";
import { viewOf } from "./view";

/**
 * The seat's book for a screen (broker edition, OB1): the one hook
 * every page that lists or counts for a salesperson reads. In any
 * company but the broker it is the whole company, so no other page
 * moves. The book follows the assignments at once: the state is the
 * only input.
 */
export interface UseBook {
  book: Book;
  staffing: Staffing;
  /** The roster person signed in. */
  me: string;
  /** May this seat assign accounts and share leads out? */
  canAssign: boolean;
  /** Keep the rows the seat may see. */
  mine<T extends Owned>(rows: readonly T[]): T[];
  /** The data set with the assignments applied and, for a salesperson,
   * cut down to their own book. */
  scoped<B extends BrokerBook>(data: B): B;
  nameOf(emp: string): string;
  /** The refusal for a client's record; `thing` names it (a claim, an
   * invoice ...). */
  refusal(clientId: string, thing?: string): string;
}

export function useBook(): UseBook {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const broker = isBrokerCompany();
  const { book, staffing, me } = useMemo(() => viewOf(data, state),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, state.role, state.seatGrants, state.brokerBook, state.clientId,
      state.meId]);
  const nameOf = useCallback((emp: string): string =>
    data.people.person(emp)?.name[lang] ?? emp, [data, lang]);
  const mine = useCallback(<T extends Owned>(rows: readonly T[]): T[] =>
    rows.filter((r) => inMyBook(book, r)), [book]);
  const scoped = useCallback(<B extends BrokerBook>(d: B): B =>
    scopeBook(withStaffing(d, staffing), book, staffing),
  [book, staffing]);
  const refusal = useCallback((id: string, thing?: string): string =>
    refusalFor(staffing, id, nameOf, thing), [staffing, nameOf]);
  return { book, staffing, me, canAssign: broker && mayAssign(state),
    mine, scoped, nameOf, refusal };
}
