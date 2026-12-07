import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BrokerDocsAction } from "./state";

/**
 * The audit line for a step on the broker's documents and onboarding.
 * Never a client's name, a number from a paper or a contact detail: the
 * subject is the record's id and the summary says what was done.
 */
export function brokerDocsAudit(a: BrokerDocsAction, c: AuditCtx)
  : AuditAddition | null {
  if (a.type === "broker-docs-file") {
    const n = a.reading.fields.length;
    return c.make("broker.reading-filed", "people",
      { kind: "broker-reading", id: `${a.reading.clientId}:` +
        `${a.reading.kind}`, label: "Scanned document" },
      `${c.who} filed a scanned ${a.reading.kind.replace(/_/g, " ")} ` +
      `after checking ${n} fields.`);
  }
  if (a.type === "broker-docs-file-undo") {
    return c.make("broker.reading-undone", "people",
      { kind: "broker-reading", id: String(a.id),
        label: "Scanned document" },
      `${c.who} took back a filed scanned document.`);
  }
  if (a.type === "broker-docs-onboard") {
    const e = a.entry;
    const what = e.step === "document" && e.docKind !== null
      ? `asked for a ${e.docKind.replace(/_/g, " ")}`
      : e.step === "intake" ? "sent the intake questionnaire"
        : "sent the welcome pack";
    return c.make("broker.onboarding-sent", "people",
      { kind: "broker-onboarding", id: e.clientId,
        label: "Client onboarding" },
      `${c.who} ${what} (${e.ref}).`);
  }
  return null;
}
