import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { ANSWERS, type MedAction } from "./state";
import { STAFF_WORD } from "../broker-claim-words";

/**
 * The audit line for a step on a medical claim: who did what to which
 * claim. Never an amount and never a client's name (the claim id is the
 * subject). The administrator's answer is recorded as its own line.
 */
export function medAudit(a: MedAction, c: AuditCtx): AuditAddition | null {
  const status = a.step.status;
  const word = STAFF_WORD[status].toLowerCase();
  const text = a.undo === true ? `took back the step "${word}".`
    : ANSWERS.includes(status)
    ? `recorded the administrator's answer: ${word} (simulated).`
    : `moved the claim to "${word}".`;
  return c.make(`people.broker-medical-${status}`, "people",
    { kind: "broker-medical-claim", id: a.claimId,
      label: `Medical claim ${a.claimId}` }, `${c.who} ${text}`);
}
