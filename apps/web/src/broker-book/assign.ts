import type { DemoState } from "../demo/state";
import { brokerBook } from "../broker-clients/source";
import { seatKind } from "./rule";
import { assignError, nextLogId, slotFor, type AssignLine, type BookAction,
  type BookStore } from "./state";
import { SLOT_EMP, type StaffSlot } from "./staff";

/**
 * The reducer of "Assign to" (broker edition, OB1). Only the principal
 * broker and the sales team manager may assign. A client's producer and
 * account handler are kept here; a sales opportunity's owner is kept
 * here too; the desk's own rows (leads, opportunities, their tasks) are
 * moved by the desk's step that runs after this one. Every assignment
 * writes one log line and an audit line (audit.ts). Pure.
 */

export const mayAssign = (s: Pick<DemoState, "role" | "seatGrants">):
  boolean => (s.role === "gm" || s.role === "manager") &&
  seatKind({ role: s.role, grants: s.seatGrants, emp: null }) === "all";

/** The data set's own producer and handler of a client, or null. */
export function baseStaff(clientId: string):
  { producer: StaffSlot; handler: StaffSlot } | null {
  const c = brokerBook().clients.find((x) => x.id === clientId);
  return c === undefined ? null
    : { producer: c.producer, handler: c.handler };
}

/** The store with a client given to `to` (and `alsoTo`): a producer
 * fills the producer slot, an account handler the handler slot; the
 * other slot stays as it was. */
export function giveClient(store: BookStore, clientId: string,
  to: readonly string[]): BookStore {
  const cur = store.clients[clientId] ?? (baseStaff(clientId) ??
    { producer: null, handler: null });
  let { producer, handler } = cur;
  for (const emp of to) {
    producer = slotFor(emp, "producer") ?? producer;
    handler = slotFor(emp, "handler") ?? handler;
  }
  return { ...store, clients: { ...store.clients,
    [clientId]: { producer, handler } } };
}

/** The roster person who owns a client's desk rows now: the producer,
 * else the account handler, else nobody. */
export function deskOwnerOf(st: { producer: StaffSlot | null;
  handler: StaffSlot | null }): string {
  const slot = st.producer ?? st.handler;
  return slot === null ? "" : SLOT_EMP[slot];
}

export function reduceBook(s: DemoState, a: BookAction): DemoState {
  if (a.type === "book-share-out") return s;
  if (!mayAssign(s) || assignError(a) !== null) return s;
  let store = s.brokerBook;
  const to = [a.to, ...(a.alsoTo === undefined ? [] : [a.alsoTo])];
  if (a.kind === "client") store = giveClient(store, a.recordId, to);
  if (a.kind === "opportunity") {
    store = { ...store, opps: { ...store.opps, [a.recordId]: a.to } };
  }
  const line: AssignLine = { id: nextLogId(store), kind: a.kind,
    recordId: a.recordId, label: a.recordId, to: a.to,
    alsoTo: a.alsoTo ?? null, by: a.by, on: a.on,
    reason: a.reason.trim(), how: "assign" };
  return { ...s, brokerBook: { ...store, log: [...store.log, line] } };
}
