import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { lostReasonWord, type BrokerRenewalAction } from "./state";

/**
 * The audit line for a renewal outcome or a logged reminder. It names
 * the seat's person and the reason, never the client's name, the
 * policy's amount or a message text. A reminder is simulated.
 */
export function brokerRenewalAudit(a: BrokerRenewalAction, c: AuditCtx)
  : AuditAddition {
  if (a.type === "broker-renewal-remind") {
    return c.make("people.broker-renewal-reminder", "people",
      { kind: "broker-client", id: a.reminder.clientId,
        label: "Renewal reminder" },
      `${c.who} logged a renewal reminder for a client. ` +
      "Demo: nothing was sent.");
  }
  const o = a.outcome;
  const what = o.outcome === "renewed" ? "marked a renewal as renewed"
    : `marked a renewal as lost (${lostReasonWord(o.reason ?? "")})`;
  return c.make("people.broker-renewal-closed", "people",
    { kind: "broker-client", id: o.clientId, label: "Renewal" },
    `${c.who} ${what}.`);
}
