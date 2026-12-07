import type { Fils } from "@payroll/engine";
import type { BkPremAction } from "../broker-premiums/state";
import { booksOf } from "../broker-premiums/world";
import type { BkPrem } from "../broker-premiums/state";
import { book } from "./source";
import type { GmEndorsement, GmStamp } from "./state";

/**
 * What "Raise the charge" does in the accounts. The endorsement's own
 * pro-rata net and VAT (whole fils, worked in endorse.ts) become one
 * premium invoice in the premium book, or a credit note for a leaver.
 * The premium book posts the journal; this file only builds the step.
 */
export function invoiceAction(e: GmEndorsement, stamp: GmStamp)
  : BkPremAction {
  return { type: "bkprem-endorsement-invoice", endorsementId: e.id,
    clientId: e.companyId, policyId: e.policyId, netFils: e.proRataFils,
    vatFils: e.vatFils, stamp };
}

export interface RaisedInvoice {
  id: string;
  no: string;
  credit: boolean;
  totalFils: Fils;
}

/** The invoice or credit note raised for an endorsement, or null. */
export function invoiceOf(own: BkPrem, endorsementId: string)
  : RaisedInvoice | null {
  const raised = own.endorsed.find((x) => x.endorsementId === endorsementId);
  if (raised === undefined) return null;
  const v = booksOf(book(), own).invoices.find((x) =>
    x.inv.id === raised.id);
  return v === undefined ? null : { id: v.inv.id, no: v.inv.invoiceNo,
    credit: v.credit, totalFils: v.inv.totalFils };
}
