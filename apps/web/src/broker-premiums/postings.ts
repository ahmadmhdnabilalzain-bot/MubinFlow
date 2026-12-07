import { fils, type Fils } from "@payroll/engine";
import type { OtherPosting } from "../ledger/derive";
import { tenantConfig } from "../tenant/tenant";
import { lineOf, type Books } from "./world";
import { booksOfState, type BooksState } from "./issued";
import { buildBrokerBook } from "./source";

/**
 * The broker's journals, one per policy event, stable id
 * `broker:prem:<event>:<key>`, balanced, dated by the event. Only
 * accounts of the ledger's existing chart are used:
 *   1310 trade receivables (what a client owes the broker)
 *   2010 trade payables    (the premium the broker owes the insurer)
 *   2310 output VAT        (5% on the invoice, from the data set)
 *   4010 income            (the broker's own fee)
 *   1010 cash              (books mode, which a broker keeps)
 * - issue (premium, endorsement up, fee, and a renewal's premium):
 *   Dr 1310 total; Cr 2010 (or 4010 for a fee) net; Cr 2310 VAT.
 * - endorse down (a deletion): the issue journal with its sides swapped.
 * - cancel: credit note, the issue journal swapped, for the unused days.
 * - payment (data set, and each paid payment link): Dr 1010, Cr 1310.
 * The posting hook returns NOTHING unless the tenant is a broker, so a
 * bank (or any other sector) never gets a broker journal.
 */
export const RECEIVABLES = "1310";
export const PAYABLES = "2010";
export const OUTPUT_VAT = "2310";
export const FEE_INCOME = "4010";
export const CASH = "1010";

type Line = OtherPosting["lines"][number];
const dr = (account: string, n: Fils | bigint): Line =>
  ({ account, debit: n, credit: 0n });
const cr = (account: string, n: Fils | bigint): Line =>
  ({ account, debit: 0n, credit: n });
const abs = (n: bigint): Fils => fils(n < 0n ? -n : n);

const BY = "Broker back office";

export function brokerPostings(b: Books): OtherPosting[] {
  const out: OtherPosting[] = [];
  const pol = new Map(b.book.policies.map((p) => [p.id, p]));
  const today = b.book.today;
  for (const v of b.invoices) {
    const i = v.inv;
    if (i.issuedOn > today) continue;
    const p = pol.get(i.policyId ?? "");
    const income = i.kind === "broker_fee" ? FEE_INCOME : PAYABLES;
    const word = i.kind === "broker_fee" ? "Broker fee"
      : i.kind === "endorsement" ? "Endorsement"
        : p?.renewsPolicyId !== undefined ? "Renewal premium"
          : "Premium";
    const net = abs(i.netFils);
    const vat = abs(i.vatFils);
    const total = fils(net + vat);
    const lines = v.credit
      ? [dr(income, net), dr(OUTPUT_VAT, vat), cr(RECEIVABLES, total)]
      : [dr(RECEIVABLES, total), cr(income, net), cr(OUTPUT_VAT, vat)];
    out.push({ id: `broker:prem:${v.credit ? "endorse-credit" : "issue"}:${
      i.id}`, date: i.issuedOn, by: BY, lines: lines.filter((l) =>
      l.debit !== 0n || l.credit !== 0n),
    source: v.credit ? "broker-credit" : "broker-invoice",
    detail: `${v.credit ? `${word} credit note` : `${word} invoice`} ${
      i.invoiceNo}${p === undefined ? ""
      : `, policy ${p.policyNo}, ${lineOf(p)}`}` });
  }
  for (const x of b.book.payments) {
    out.push(payment(`broker:prem:pay:${x.id}`, x.at.slice(0, 10),
      x.amountFils, `Payment on ${invoiceNo(b, x.invoiceId)}, ` +
      x.method));
  }
  for (const r of b.receipts) {
    out.push(payment(`broker:prem:pay:${r.no}`, r.on, r.amount,
      `Receipt ${r.no} on ${invoiceNo(b, r.invoiceId)}, payment link ` +
      `(${r.method})`));
  }
  for (const c of b.credits) {
    if (c.total === 0n) continue;
    out.push({ id: `broker:prem:cancel:${c.policyId}`, date: c.on,
      by: BY, source: "broker-credit",
      detail: `Credit note ${c.no}, policy cancelled: ${c.reason}`,
      lines: [dr(PAYABLES, c.net), dr(OUTPUT_VAT, c.vat),
        cr(RECEIVABLES, c.total)].filter((l) => l.debit !== 0n ||
        l.credit !== 0n) });
  }
  return out;
}

const invoiceNo = (b: Books, id: string): string =>
  b.invoices.find((v) => v.inv.id === id)?.inv.invoiceNo ?? id;

const payment = (id: string, date: string, amount: Fils, detail: string):
  OtherPosting => ({ id, date, by: BY, detail, source: "broker-receipt",
  lines: [dr(CASH, amount), cr(RECEIVABLES, amount)] });

/** True only for a broker tenant. */
export const isBroker = (): boolean =>
  tenantConfig().sector.profile === "broker";

/** The ledger's posting hook: [] unless the tenant is a broker. */
export function brokerHook(s: BooksState): readonly OtherPosting[] {
  if (!isBroker()) return [];
  return brokerPostings(booksOfState(buildBrokerBook(), s));
}
