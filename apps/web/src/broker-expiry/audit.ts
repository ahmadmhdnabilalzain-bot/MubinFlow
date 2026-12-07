import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BkExpAction } from "./state";

/** The audit line for a step on an expiring document: who, what. */
export function bkExpAudit(a: BkExpAction, c: AuditCtx)
  : AuditAddition | null {
  const subject = { kind: "broker-document", id: a.id,
    label: "Expiring document" };
  const make = (code: string, text: string): AuditAddition =>
    c.make(`people.broker-expiry-${code}`, "people", subject,
      `${c.who} ${text}`);
  switch (a.type) {
    case "bkexp-task":
      return make("task", "made a task for the handler about an " +
        "expiring document.");
    case "bkexp-task-undo":
      return make("task-undone", "took back a task about an expiring " +
        "document.");
    case "bkexp-remind":
      return make("reminder", "prepared a reminder to the client about " +
        "an expiring document (Demo, nothing was sent).");
    case "bkexp-remind-undo":
      return make("reminder-undone", "took back a reminder about an " +
        "expiring document.");
  }
}
