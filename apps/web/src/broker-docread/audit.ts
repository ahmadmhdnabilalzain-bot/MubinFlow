import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { KIND_TITLE } from "./kinds";
import type { DocReadAction } from "./state";

/**
 * The audit line for a paper read and saved. Never a name, a number
 * from the paper or a date of birth: the subject is the record's id and
 * the summary says what was done and how many notes it carried.
 */
export function docReadAudit(a: DocReadAction, c: AuditCtx)
  : AuditAddition | null {
  const r = a.reading;
  const checks = r.notes.filter((n) => n.severity === "check").length;
  return c.make("broker.paper-read", "people",
    { kind: "broker-paper", id: `${r.subject ?? "none"}:${r.kind}`,
      label: "Document read" },
    `${c.who} saved a ${KIND_TITLE[r.kind].toLowerCase()} read by the ` +
    `demo reader (${r.notes.length} notes, ${checks} worth checking).`);
}
