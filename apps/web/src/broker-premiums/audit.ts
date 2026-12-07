import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BkPremAction } from "./state";

/**
 * The audit line for a premium step: who did what to which invoice
 * or link. Never an amount or a client's name.
 */
export function bkPremAudit(a: BkPremAction, c: AuditCtx):
  AuditAddition | null {
  const subject = (id: string, label: string) =>
    ({ kind: "broker-invoice", id, label });
  switch (a.type) {
    case "bkprem-link-new":
      return c.make("pay.broker-link-created", "pay",
        subject(a.invoiceId, "Premium invoice"),
        `${c.who} made a Demo payment link for a premium invoice.`);
    case "bkprem-link-pay":
      return c.make("pay.broker-link-paid", "pay",
        subject(a.linkId, "Payment link"),
        `${c.who} recorded a payment on a Demo payment link; a receipt ` +
        "was raised.");
    case "bkprem-client-pay":
      return c.make("pay.broker-client-paid", "pay",
        subject(a.invoiceId, "Premium invoice"),
        `${c.who} paid a premium invoice in the app (Demo payment); a ` +
        "receipt was raised.");
    case "bkprem-endorsement-invoice":
      return c.make("pay.broker-endorsement-invoiced", "pay",
        subject(a.endorsementId, "Premium invoice"),
        `${c.who} raised ${a.netFils < 0n ? "a credit note" : "an invoice"
        } for a group medical endorsement (Demo).`);
    case "bkprem-cancel":
      return c.make("pay.broker-policy-cancelled", "pay",
        subject(a.policyId, "Policy"),
        `${c.who} cancelled a policy (Demo): the unused premium is a ` +
        "credit note, the commission on it a clawback.");
    case "bkprem-cancel-send":
      return c.make("pay.broker-cancel-sent", "pay",
        subject(a.policyId, "Policy"),
        `${c.who} sent a policy cancellation to the insurer (Demo, ` +
        "nothing was sent).");
    case "bkprem-cancel-undo":
      return c.make("pay.broker-cancel-undone", "pay",
        subject(a.policyId, "Policy"),
        `${c.who} took back a policy cancellation before it was sent.`);
    case "bkprem-plan-new":
      return c.make("pay.broker-plan-created", "pay",
        subject(a.invoiceId, "Premium invoice"),
        `${c.who} set up an instalment plan of ${a.n} on a premium ` +
        "invoice.");
  }
}
