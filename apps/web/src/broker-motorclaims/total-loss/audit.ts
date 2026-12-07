import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { TlAction } from "./state";

const DOC_LABEL: Record<string, string> = {
  "finance-clearance": "finance company clearance letter",
  "cancellation-or-transfer": "vehicle cancellation or transfer " +
    "certificate",
  "spare-keys": "spare keys handover",
};

/**
 * The audit line for a step on a total loss: who did what to which
 * claim. Never an amount (the settlement figures live on the claim
 * page). An undo is its own line (the trail is append only).
 */
export function tlAudit(a: TlAction, c: AuditCtx): AuditAddition | null {
  const subject = { kind: "broker-motor-claim", id: a.claimId,
    label: `Motor claim ${a.claimId}, total loss` };
  const make = (area: "people" | "pay", code: string, text: string)
    : AuditAddition => c.make(`${area}.broker-total-loss-${code}`, area,
    subject, `${c.who} ${text}`);
  switch (a.type) {
    case "broker-tl-seed":
      return null;
    case "broker-tl-financed":
      return make("people", "financed", a.value
        ? "recorded that the vehicle is financed."
        : "recorded that the vehicle is not financed.");
    case "broker-tl-doc":
      return make("people", a.present ? "doc-in" : "doc-out",
        `marked the ${DOC_LABEL[a.key] ?? a.key} as ${a.present
          ? "done" : "not done"}.`);
    case "broker-tl-refund":
      return make("people", "refund", a.value === "refund"
        ? "chose to refund the unused premium to the client."
        : "chose to transfer the unused premium to the replacement " +
          "policy.");
    case "broker-tl-settle":
      return make("pay", "settled", "marked the total loss settled " +
        "and created a high priority lead for the replacement vehicle.");
    case "broker-tl-close":
      return make("people", "closed", "closed the total loss claim.");
    case "broker-tl-unsettle":
      return make("pay", "unsettled", "took back the total loss " +
        "settlement and its replacement vehicle lead.");
  }
}
