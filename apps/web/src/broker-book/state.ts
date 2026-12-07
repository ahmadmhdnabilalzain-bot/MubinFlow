import type { ClientStaff, Staffing } from "./rule";
import { HANDLER_SLOTS, PRODUCER_SLOTS, SALESPEOPLE, empOfSlot,
  isSalesperson, salespersonOf, type StaffSlot } from "./staff";

/**
 * Who has which account (broker edition, OB1): the assignments the
 * sales team manager and the principal broker make. A client's producer
 * and account handler are kept by client id; an opportunity's owner by
 * opportunity id. Leads and opportunities of the sales desk keep their
 * owner in the desk's own store (the reducer in assign.ts writes both,
 * so they never differ). One audit line per assignment says who, what
 * and why. The list is the audit trail's detail, not its source.
 *
 * Online buyers (clients "fnc-<n>") start with nobody: they wait in the
 * queue "New leads to assign" until the manager gives them out.
 */

export interface AssignLine {
  /** "as-0001": the position in the log, so ids never repeat. */
  id: string;
  kind: "lead" | "opportunity" | "client";
  recordId: string;
  /** A short name for the record, for the log line only. */
  label: string;
  /** Roster person the record went to (the producer, for a client). */
  to: string;
  /** For a client: the second person, when both were chosen. */
  alsoTo: string | null;
  /** The roster person who made the change. */
  by: string;
  on: string;
  reason: string;
  /** "assign" by hand, "share" by "Share out evenly". */
  how: "assign" | "share";
}

export interface BookStore {
  clients: Record<string, { producer: StaffSlot | null;
    handler: StaffSlot | null }>;
  /** Roster id of the owner, by desk opportunity id (b-opp-NNN). */
  opps: Record<string, string>;
  log: AssignLine[];
  /** Where "Share out evenly" starts next: the salesperson's position
   * in the round-robin order, kept so the next lead goes to the next. */
  cursor: number;
}

export interface BookSlice { brokerBook: BookStore }

export const BOOK_INITIAL: BookSlice = {
  brokerBook: { clients: {}, opps: {}, log: [], cursor: 0 },
};

export const REASON_MAX = 140;

export type BookAction =
  | { type: "book-assign"; kind: AssignLine["kind"]; recordId: string;
    /** The roster person to give it to. For a client a producer fills
     * the producer slot and an account handler the handler slot. */
    to: string; alsoTo?: string; reason: string; by: string;
    on: string }
  | { type: "book-share-out"; by: string; on: string };

/** The salesperson's order in a share-out: handlers, then producers
 * (by slot), so the same leads go to the same people every time. */
export const SHARE_ORDER: readonly string[] = [
  ...HANDLER_SLOTS, ...PRODUCER_SLOTS].map(empOfSlot);

/** The people a lead may go to: every salesperson, in the same order. */
export const ASSIGNABLE: readonly string[] = SALESPEOPLE.map((s) => s.emp);

const FUNNEL_CLIENT = /^fnc-\d+$/;

/** A client the public journeys made: nobody holds it until assigned. */
export const isOnlineClient = (id: string): boolean =>
  FUNNEL_CLIENT.test(id);

/** The assignments in force, as the rule reads them. `base` is the data
 * set's own producer and handler of a client (null for an online buyer
 * nobody has been given). */
export function staffingOf(store: BookStore,
  base: (clientId: string) => ClientStaff | null): Staffing {
  return {
    clientStaff: (id) => {
      const own = store.clients[id];
      if (own !== undefined) return own;
      if (isOnlineClient(id)) return { producer: null, handler: null };
      return base(id) ?? { producer: null, handler: null };
    },
    oppOwner: (id) => store.opps[id] ?? null,
  };
}

/** The slot a salesperson fills as producer or as account handler. */
export function slotFor(emp: string, as: "producer" | "handler"):
  StaffSlot | null {
  const p = salespersonOf(emp);
  if (p === null) return null;
  const isHandler = p.slot.startsWith("AH");
  return (as === "handler") === isHandler ? p.slot : null;
}

/** Why an assignment cannot be made, or null when it can. */
export function assignError(a: Extract<BookAction, { type: "book-assign" }>):
  string | null {
  if (!isSalesperson(a.to)) return "Pick a salesperson.";
  if (a.alsoTo !== undefined && !isSalesperson(a.alsoTo)) {
    return "Pick a salesperson.";
  }
  if (a.reason.trim() === "") return "Give a short reason.";
  if (a.reason.length > REASON_MAX) return "The reason is too long.";
  return null;
}

export const nextLogId = (s: BookStore): string =>
  `as-${String(s.log.length + 1).padStart(4, "0")}`;
