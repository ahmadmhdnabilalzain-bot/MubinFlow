/* Cash reimbursement: eligibility and the submit checklist. */
import type { ClaimDocs, DocKey, MotorPolicyTerms } from "./types";

export interface Eligibility {
  readonly eligible: boolean;
  readonly reason: string;
}

export function eligibility(
  terms: MotorPolicyTerms,
  hadInsurerAgreement: boolean,
): Eligibility {
  if (!terms.cashSettlementAllowed) {
    return {
      eligible: false,
      reason: "The policy does not allow cash settlement.",
    };
  }
  if (terms.insurerAgreementNeededFirst && !hadInsurerAgreement) {
    return {
      eligible: false,
      reason: "The policy needs the insurer's agreement before the "
        + "repair, and there was none.",
    };
  }
  return {
    eligible: true,
    reason: terms.insurerAgreementNeededFirst
      ? "Cash settlement is allowed and the insurer agreed first."
      : "Cash settlement is allowed and no prior agreement is needed.",
  };
}

export interface ChecklistItem {
  readonly key: DocKey;
  readonly label: string;
  readonly present: boolean;
}

export const REIMBURSEMENT_DOCS: readonly {
  key: DocKey; label: string;
}[] = [
  { key: "police-report", label: "Police accident report" },
  { key: "tax-invoices", label: "Original tax invoices" },
  { key: "proof-of-payment", label: "Proof of payment" },
  { key: "before-photos", label: "Photos before the repair" },
  { key: "after-photos", label: "Photos after the repair" },
  { key: "iban-certificate", label: "IBAN certificate" },
];

export function buildChecklist(
  list: readonly { key: DocKey; label: string }[],
  docs: ClaimDocs,
): ChecklistItem[] {
  return list.map((d) => ({ ...d, present: docs[d.key] === true }));
}

/** Every item with its state; items not present block submission. */
export function checklist(docs: ClaimDocs): ChecklistItem[] {
  return buildChecklist(REIMBURSEMENT_DOCS, docs);
}

export function blockers(docs: ClaimDocs): ChecklistItem[] {
  return checklist(docs).filter((i) => !i.present);
}

export function canSubmit(docs: ClaimDocs): boolean {
  return blockers(docs).length === 0;
}
