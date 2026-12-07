import type { Fils } from "@payroll/engine";

/**
 * What a client does in the app. A page raises one of these through
 * its `onAction` prop; the shell turns it into a state change and an
 * audit entry (every action writes one). Pages also keep the result on
 * screen themselves, so they work before the shell is wired.
 */
export type PortalAction =
  | { type: "portal-claim-start"; policyId: string; person: string;
    amountFils: Fils; treatedOn: string; filedOn: string }
  | { type: "portal-pay-link-open"; invoiceId: string }
  | { type: "portal-pay"; invoiceId: string; amountFils: Fils;
    method: "card" | "wallet" | "instalment" }
  | { type: "portal-document-download"; documentId: string }
  | { type: "portal-message-send"; body: string };

export type OnPortalAction = (a: PortalAction) => void;
