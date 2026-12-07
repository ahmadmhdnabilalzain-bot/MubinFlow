import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BookAction } from "./state";

/**
 * The audit line of an assignment: who gave what to whom, and why. It
 * names the roster people and the record's id, never a client's name or
 * a contact detail.
 */
export function bookAudit(a: BookAction, c: AuditCtx): AuditAddition | null {
  if (a.type === "book-share-out") {
    return c.make("people.broker-book-share-out", "people",
      { kind: "broker-book", id: "share-out", label: "New leads" },
      `${c.who} shared the new leads out evenly among the salespeople.`);
  }
  const name = (id: string): string => c.d.people.person(id)?.name.en ?? id;
  const what = a.kind === "client" ? "a client"
    : a.kind === "lead" ? "a lead" : "an opportunity";
  const to = [a.to, ...(a.alsoTo === undefined ? [] : [a.alsoTo])]
    .map(name).join(" and ");
  return c.make("people.broker-book-assign", "people",
    { kind: "broker-book", id: a.recordId, label: "Assignment" },
    `${c.who} gave ${what} to ${to}. Reason: ${a.reason.trim()}`);
}
