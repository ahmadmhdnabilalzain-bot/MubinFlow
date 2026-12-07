import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import { REIMBURSEMENT_DOCS } from "../../motorclaims";
import type { ReimbAction } from "./state";

const DOC_LABEL = new Map<string, string>(
  REIMBURSEMENT_DOCS.map((d) => [d.key, d.label.toLowerCase()]));

/**
 * The audit line for a step on a cash reimbursement: who did what to
 * which claim. Never an amount, an IBAN or a document's content. An
 * undo is its own line (the trail is append only).
 */
export function reimbAudit(a: ReimbAction, c: AuditCtx)
  : AuditAddition | null {
  const subject = { kind: "broker-motor-claim", id: a.claimId,
    label: `Motor claim ${a.claimId}, cash reimbursement` };
  const make = (code: string, text: string): AuditAddition =>
    c.make(`people.broker-reimb-${code}`, "people", subject,
      `${c.who} ${text}`);
  switch (a.type) {
    case "broker-reimb-seed":
      return null;
    case "broker-reimb-agreement":
      return make("agreement", a.value
        ? "recorded that the insurer agreed before the repair."
        : "recorded that the insurer gave no prior agreement.");
    case "broker-reimb-doc":
      return make(a.present ? "doc-in" : "doc-out", `marked the ${
        DOC_LABEL.get(a.key) ?? a.key} as ${a.present ? "received"
          : "missing"}.`);
    case "broker-reimb-submit":
      return make("submitted", `sent the claim packet ${a.submission.ref
      } to the insurer's claims desk (simulated).`);
    case "broker-reimb-reply":
      return make("reply", `recorded the insurer's answer: ${
        a.answer.state.replace("-", " ")} (simulated).`);
    case "broker-reimb-unsubmit":
      return make("unsubmitted", "took back the claim packet submission.");
  }
}
