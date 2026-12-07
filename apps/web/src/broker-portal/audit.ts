import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BrokerPortalAction } from "./state";

/**
 * One audit line for each thing a client does in the app: who, what,
 * which record. Never an amount, a message text, a password or a
 * payment detail.
 */
export function brokerPortalAudit(a: BrokerPortalAction, c: AuditCtx)
  : AuditAddition {
  const make = (code: string, id: string, label: string, text: string)
    : AuditAddition => c.make(`access.broker-portal-${code}`, "access",
    { kind: "broker-portal", id, label }, `${c.who} ${text}`);
  switch (a.type) {
    case "portal-claim-start":
      return make("claim-started", a.policyId, "Client claim",
        "started a medical claim in the app.");
    case "portal-pay-link-open":
      return make("pay-link-opened", a.invoiceId, "Client payment",
        "opened the demo payment link for an invoice.");
    case "portal-pay":
      return make("paid", a.invoiceId, "Client payment",
        `paid an invoice by ${a.method} (demo, nothing charged).`);
    case "portal-document-download":
      return make("document-downloaded", a.documentId, "Client document",
        "downloaded a sample document.");
    case "portal-message-send":
      return make("message-sent", "message", "Client message",
        "sent a message to their account handler.");
  }
}
