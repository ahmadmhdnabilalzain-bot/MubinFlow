import { fils } from "@payroll/engine";
import { addDays, type BrokerBook, type Payment, type PremiumInvoice }
  from "./source";
import type { BkPrem } from "./state";
import { booksOf, type Books } from "./world";

/**
 * Policies issued in Bind and issue (#/crm/issue) become premium
 * invoices in the premium book: net premium plus VAT as quoted, in
 * whole fils. "Premium paid" there is a payment of the whole total.
 * Pure: it reads placements only (a structural type, so this module
 * does not import the CRM).
 */
export interface IssuedPlacement {
  id: string;
  policyNo: string | null;
  issuedOn: string | null;
  paidOn: string | null;
  totalFils: number;
  netFils?: number | undefined;
  vatFils?: number | undefined;
  offerType?: string | undefined;
  companyId?: string | null | undefined;
}

export interface IssuedInvoice {
  inv: PremiumInvoice;
  line: "motor" | "medical";
  payment: Payment | null;
}

/** Days a client has to pay an issued premium. */
export const ISSUED_DUE_DAYS = 30;

export function issuedInvoices(placements: readonly IssuedPlacement[] |
  undefined, clientIds: ReadonlySet<string>): IssuedInvoice[] {
  const out: IssuedInvoice[] = [];
  for (const x of placements ?? []) {
    if (x.policyNo === null || x.issuedOn === null) continue;
    const net = BigInt(x.netFils ?? x.totalFils - (x.vatFils ?? 0));
    const vat = BigInt(x.vatFils ?? 0);
    const total = BigInt(x.totalFils);
    const comp = (x.companyId ?? "").replace(/^b-comp-/, "");
    const clientId = clientIds.has(comp) ? comp : (x.companyId ?? "");
    const id = `inv-iss-${x.id}`;
    out.push({ line: (x.offerType ?? "").startsWith("motor")
      ? "motor" : "medical",
    inv: { id, invoiceNo: `INV-${x.policyNo.replace(/^[A-Z]+-/, "")}`, clientId,
      kind: "premium", issuedOn: x.issuedOn,
      dueOn: addDays(x.issuedOn, ISSUED_DUE_DAYS), netFils: fils(net),
      vatFils: fils(vat), totalFils: fils(total), status: "invoiced" },
    payment: x.paidOn === null ? null : { id: `pay-iss-${x.id}`,
      invoiceId: id, clientId, at: `${x.paidOn}T09:00:00`,
      amountFils: fils(total), method: "card" } });
  }
  return out;
}

/** The state slices the premium books read. */
export interface BooksState {
  bkPrem: BkPrem;
  crm?: { placements?: readonly IssuedPlacement[] | undefined };
}

/** The premium books of the story as it stands: the data set, the
 * steps taken here and the policies issued in Bind and issue. */
export function booksOfState(book: BrokerBook, s: BooksState): Books {
  const ids = new Set(book.clients.map((c) => c.id));
  return booksOf(book, s.bkPrem,
    issuedInvoices(s.crm?.placements, ids));
}
