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
  line: "motor" | "medical" | "home" | "property";
  payment: Payment | null;
}

const pad5 = (n: number): string => String(n).padStart(5, "0");

/** The last number of the data set's own invoices ("INV-2026-00127"
 * is 127), so an invoice made here carries on from it. */
export function invoiceBaseOf(book: Pick<BrokerBook, "invoices">): number {
  let top = 0;
  for (const i of book.invoices) {
    const m = /^INV-\d{4}-(\d{5})$/.exec(i.invoiceNo);
    if (m !== null) top = Math.max(top, Number(m[1]));
  }
  return top;
}

const isMedical = (x: IssuedPlacement): boolean =>
  !(x.offerType ?? "").startsWith("motor");

/**
 * The invoice number of every issued medical policy, in the book's own
 * style (INV-2026-00128), numbered on from the data set's last one in
 * the order the policies were issued. The one place that makes it: the
 * premium book, Client 360 and the client's app read the same number.
 * (The motor journey's invoices keep their own numbers.)
 */
export function medicalInvoiceNos(placements: readonly IssuedPlacement[] |
  undefined, base: number): ReadonlyMap<string, string> {
  const out = new Map<string, string>();
  let n = base;
  for (const x of placements ?? []) {
    if (x.policyNo === null || x.issuedOn === null || !isMedical(x)) {
      continue;
    }
    n += 1;
    out.set(x.id, `INV-${x.issuedOn.slice(0, 4)}-${pad5(n)}`);
  }
  return out;
}

/** Days a client has to pay an issued premium. */
export const ISSUED_DUE_DAYS = 30;

export function issuedInvoices(placements: readonly IssuedPlacement[] |
  undefined, clientIds: ReadonlySet<string>, base = 0,
policyIds: ReadonlyMap<string, string> = new Map()): IssuedInvoice[] {
  const out: IssuedInvoice[] = [];
  const medical = medicalInvoiceNos(placements, base);
  for (const x of placements ?? []) {
    if (x.policyNo === null || x.issuedOn === null) continue;
    const net = BigInt(x.netFils ?? x.totalFils - (x.vatFils ?? 0));
    const vat = BigInt(x.vatFils ?? 0);
    const total = BigInt(x.totalFils);
    const comp = (x.companyId ?? "").replace(/^b-comp-/, "");
    const clientId = clientIds.has(comp) ? comp : (x.companyId ?? "");
    const id = `inv-iss-${x.id}`;
    const offer = x.offerType ?? "";
    out.push({ line: offer.startsWith("motor") ? "motor"
      : offer === "home" ? "home"
        : offer.startsWith("property") ? "property" : "medical",
    inv: { id, invoiceNo: medical.get(x.id) ??
      `INV-${x.policyNo.replace(/^[A-Z]+-/, "")}`,
      clientId, ...(policyIds.has(x.id) ? { policyId: policyIds.get(x.id)! }
        : {}), kind: "premium", issuedOn: x.issuedOn,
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
  /** Company property policies issued here (broker-property): the same
   * placement shape, so their premiums are invoiced like any other. */
  bkProperty?: { placements: readonly IssuedPlacement[] } | undefined;
  crm?: { placements?: readonly IssuedPlacement[] | undefined;
    healthSales?: Readonly<Record<string, { placementId: string | null }>>
      | undefined };
}

/** The policy row an online health sale made (broker-funnel/health
 * book.ts `pol-ol-NNNN`), by its placement. */
const policyIdsOf = (s: BooksState): ReadonlyMap<string, string> =>
  new Map(Object.entries(s.crm?.healthSales ?? {}).flatMap(([id, x]) =>
    x.placementId === null ? [] : [[x.placementId,
      `pol-${id.startsWith("hsl-") ? "hm" : "ol"}-${id.slice(-4)}`] as
      const]));

/** The premium books of the story as it stands: the data set, the
 * steps taken here and the policies issued in Bind and issue. */
export function booksOfState(book: BrokerBook, s: BooksState): Books {
  const ids = new Set(book.clients.map((c) => c.id));
  const placements = [...(s.crm?.placements ?? []),
    ...(s.bkProperty?.placements ?? [])];
  return booksOf(book, s.bkPrem, issuedInvoices(placements, ids,
    invoiceBaseOf(book), policyIdsOf(s)));
}
