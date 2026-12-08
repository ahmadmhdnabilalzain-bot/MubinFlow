import { fils, mulDiv, type Fils } from "@payroll/engine";
import { addDays, diffDays, vatOf, type BrokerBook, type Instalment,
  type Policy, type PremiumInvoice } from "./source";
import type { IssuedInvoice } from "./issued";
import type { BkPrem } from "./state";

/**
 * The premium books, worked out from the broker data set and the
 * story's own steps (links made, receipts raised, plans set up). Pure:
 * no clock (the day is the data set's today), no module state. It
 * reads broker records only; the bank's records are never touched.
 */
export type Line = "motor" | "medical" | "home" | "property";
export const LINES: readonly Line[] = ["motor", "medical", "home"];

export const lineOf = (p: Policy): Line =>
  p.kind.startsWith("motor") ? "motor"
    : p.kind === "home" ? "home" : "medical";

export interface Receipt {
  /** RC-L-0001 for a receipt a paid link made in this story. */
  no: string;
  invoiceId: string;
  amount: Fils;
  on: string;
  method: string;
  linkId: string | null;
  instalmentN: number | null;
}

export interface PlanView {
  id: string;
  invoiceId: string;
  instalments: readonly (Instalment & { paid: boolean })[];
  /** Set up in this story (not from the data set). */
  own: boolean;
}

export interface InvoiceView {
  inv: PremiumInvoice;
  line: Line;
  paid: Fils;
  owed: Fils;
  plan: PlanView | null;
  /** Past due now: the missed instalments, or the whole balance. */
  pastDue: Fils;
  daysLate: number;
  /** A credit (a deletion) is never collected. */
  credit: boolean;
}

export interface CreditNote {
  no: string;
  policyId: string;
  clientId: string;
  line: Line;
  on: string;
  net: Fils;
  vat: Fils;
  total: Fils;
  reason: string;
}

export interface PastDue {
  invoiceId: string;
  invoiceNo: string;
  clientId: string;
  policyId: string | null;
  line: Line;
  owed: Fils;
  dueOn: string;
  daysLate: number;
}

export interface Books {
  book: BrokerBook;
  invoices: readonly InvoiceView[];
  receipts: readonly Receipt[];
  credits: readonly CreditNote[];
  pastDue: readonly PastDue[];
}

/** Credited or refunded in the data set: nothing is collected. */
const closed = (s: PremiumInvoice["status"]): boolean =>
  s === "credited" || s === "refunded";

/** The pro-rata credit for the unused days of a cancelled policy:
 * the net premium times days left over the days in the term. */
export function creditOf(p: Policy): CreditNote | null {
  if (p.status !== "cancelled" || p.cancelledOn === undefined) return null;
  const term = Math.max(1, diffDays(p.start, p.end) + 1);
  const left = Math.max(0, Math.min(term, diffDays(p.cancelledOn, p.end)));
  const net = mulDiv(p.premiumFils, BigInt(left), BigInt(term), "HALF_UP");
  const vat = vatOf(net);
  return { no: `CN-${p.policyNo}`, policyId: p.id, clientId: p.clientId,
    line: lineOf(p), on: p.cancelledOn, net, vat,
    total: fils(net + vat), reason: p.cancelReason ?? "Cancelled" };
}

/** N equal instalments, the last one carries the remainder. */
export function splitPlan(total: Fils, n: number, first: string):
  { n: number; dueOn: string; amountFils: Fils }[] {
  const each = mulDiv(total, 1n, BigInt(n), "DOWN");
  return Array.from({ length: n }, (_, k) => ({ n: k + 1,
    dueOn: addDays(first, 30 * k),
    amountFils: k === n - 1 ? fils(total - each * BigInt(n - 1))
      : each }));
}

/** The last number the data set's invoices carry (the sequence the
 * story's own invoices continue). */
const lastNo = (book: BrokerBook): number => Math.max(0, ...book.invoices
  .map((i) => Number(/(\d+)$/.exec(i.invoiceNo)?.[1] ?? 0)));

/**
 * The data set with the story's endorsement invoices added: a charge
 * is an `INV-2026-` invoice, a refund a `CN-2026-` credit note, in the
 * data set's own sequence, due in 30 days (a credit is never due).
 * Returns the book itself when there are none. Every reader of the
 * premium book goes through `booksOf`, so one place feeds them all.
 */
export function withEndorsed(book: BrokerBook, s: BkPrem): BrokerBook {
  if (s.endorsed.length === 0) return book;
  const first = lastNo(book);
  const own: PremiumInvoice[] = s.endorsed.map((e, i) => {
    const credit = e.totalFils < 0n;
    const no = String(first + i + 1).padStart(5, "0");
    return { id: e.id, invoiceNo: `${credit ? "CN" : "INV"}-2026-${no}`,
      clientId: e.clientId, policyId: e.policyId,
      endorsementId: e.endorsementId, kind: "endorsement",
      issuedOn: e.issuedOn, dueOn: credit ? e.issuedOn
        : addDays(e.issuedOn, 30), netFils: e.netFils, vatFils: e.vatFils,
      totalFils: e.totalFils, status: credit ? "credited" : "invoiced" };
  });
  return { ...book, invoices: [...book.invoices, ...own] };
}

/**
 * Receipts as the books count them. A paid link pays at most what is
 * still owed on its invoice and never an instalment already paid, so
 * Paid + Owed always equals the total, to the fil.
 */
function effectiveReceipts(book: BrokerBook, s: BkPrem): Receipt[] {
  const total = new Map(book.invoices.map((i) => [i.id, i.totalFils]));
  const paidBy = new Map<string, bigint>();
  const rowsPaid = new Set<string>();
  for (const p of book.payments) {
    paidBy.set(p.invoiceId, (paidBy.get(p.invoiceId) ?? 0n) +
      p.amountFils);
  }
  for (const pl of book.instalmentPlans) {
    for (const i of pl.instalments) {
      if (i.paymentId !== undefined) rowsPaid.add(`${pl.invoiceId}:${i.n}`);
    }
  }
  const out: Receipt[] = [];
  s.links.filter((l) => l.paidOn !== null).forEach((l, i) => {
    const key = `${l.invoiceId}:${l.instalmentN}`;
    const left = (total.get(l.invoiceId) ?? 0n) -
      (paidBy.get(l.invoiceId) ?? 0n);
    const twice = l.instalmentN !== null && rowsPaid.has(key);
    const amount = twice || left <= 0n ? 0n
      : l.amount < left ? l.amount : left;
    if (amount <= 0n) return;
    if (l.instalmentN !== null) rowsPaid.add(key);
    paidBy.set(l.invoiceId, (paidBy.get(l.invoiceId) ?? 0n) + amount);
    out.push({ no: `RC-L-${String(i + 1).padStart(4, "0")}`,
      invoiceId: l.invoiceId, amount: fils(amount), on: l.paidOn ?? "",
      method: l.method ?? "card", linkId: l.id,
      instalmentN: l.instalmentN });
  });
  return out;
}

export function booksOf(base: BrokerBook, s: BkPrem,
  issued: readonly IssuedInvoice[] = []): Books {
  const own = withEndorsed(base, s);
  const book: BrokerBook = issued.length === 0 ? own : { ...own,
    invoices: [...own.invoices, ...issued.map((x) => x.inv)],
    payments: [...own.payments, ...issued.flatMap((x) =>
      x.payment === null ? [] : [x.payment])] };
  const issuedLine = new Map(issued.map((x) => [x.inv.id, x.line]));
  const pol = new Map(book.policies.map((p) => [p.id, p]));
  const receipts = effectiveReceipts(book, s);
  const paidBy = new Map<string, bigint>();
  for (const p of book.payments) {
    paidBy.set(p.invoiceId, (paidBy.get(p.invoiceId) ?? 0n) +
      p.amountFils);
  }
  const datasetPaid = new Map(paidBy);
  for (const r of receipts) {
    paidBy.set(r.invoiceId, (paidBy.get(r.invoiceId) ?? 0n) + r.amount);
  }
  const rowPaid = (invoiceId: string, n: number): boolean =>
    receipts.some((r) => r.invoiceId === invoiceId && r.instalmentN === n);
  const plans = new Map<string, PlanView>();
  for (const pl of book.instalmentPlans) {
    plans.set(pl.invoiceId, { id: pl.id, invoiceId: pl.invoiceId,
      own: false, instalments: pl.instalments.map((i) =>
        ({ ...i, paid: i.paymentId !== undefined ||
          rowPaid(pl.invoiceId, i.n) })) });
  }
  for (const pl of s.plans) {
    const inv = book.invoices.find((i) => i.id === pl.invoiceId);
    if (inv === undefined || plans.has(inv.id)) continue;
    /** Cut once, from the balance when the plan was set up. */
    const base = pl.base ?? fils(inv.totalFils -
      (datasetPaid.get(inv.id) ?? 0n));
    plans.set(inv.id, { id: pl.id, invoiceId: inv.id, own: true,
      instalments: splitPlan(fils(base), pl.n, pl.firstDue).map((i) =>
        ({ ...i, paid: rowPaid(inv.id, i.n) })) });
  }
  const today = book.today;
  const invoices: InvoiceView[] = book.invoices.map((inv) => {
    const p = pol.get(inv.policyId ?? "");
    const credit = inv.totalFils < 0n;
    const paid = fils(paidBy.get(inv.id) ?? 0n);
    const owed = credit || closed(inv.status) ? 0n
      : fils(inv.totalFils > paid ? inv.totalFils - paid : 0n);
    const plan = plans.get(inv.id) ?? null;
    let pastDue = 0n;
    let due = inv.dueOn;
    if (owed > 0n) {
      if (plan === null) {
        if (inv.dueOn < today || inv.status === "overdue") pastDue = owed;
      } else {
        const missed = plan.instalments.filter((i) => !i.paid
          && i.dueOn < today);
        pastDue = missed.reduce((n, i) => n + i.amountFils, 0n);
        due = missed[0]?.dueOn ?? inv.dueOn;
      }
    }
    const line = issuedLine.get(inv.id) ??
      (p === undefined ? "medical" : lineOf(p));
    return { inv, line, paid,
      owed: fils(owed), plan, pastDue: fils(pastDue), credit,
      daysLate: pastDue > 0n ? diffDays(due, today) : 0 };
  });
  const credits = book.policies.map(creditOf)
    .filter((c): c is CreditNote => c !== null);
  const pastDue: PastDue[] = invoices.filter((v) => v.pastDue > 0n)
    .map((v) => ({ invoiceId: v.inv.id, invoiceNo: v.inv.invoiceNo,
      clientId: v.inv.clientId, policyId: v.inv.policyId ?? null,
      line: v.line, owed: v.pastDue, daysLate: v.daysLate,
      dueOn: addDays(today, -v.daysLate) }))
    .sort((a, b) => b.daysLate - a.daysLate ||
      a.invoiceNo.localeCompare(b.invoiceNo));
  return { book, invoices, receipts, credits, pastDue };
}

/** No premium activity yet: the data set alone. */
export const NO_PREM: BkPrem = { links: [], plans: [], endorsed: [] };

/**
 * THE past-due rule, used by Home, Insights, Client 360 and the
 * premiums past-due page, so one figure shows everywhere. An invoice
 * is overdue when it still owes money and either its state is
 * "overdue" or it is unpaid or part paid past its due day by the demo
 * clock. With an instalment plan only the instalments missed by the
 * demo clock are overdue, so a part paid invoice whose instalments are
 * on time is not. Credit notes and settled invoices never are.
 */
export function pastDueRows(book: BrokerBook, own: BkPrem = NO_PREM):
  readonly PastDue[] {
  return booksOf(book, own).pastDue;
}

/** Overdue amount per invoice id, for callers that group it. */
export function pastDueByInvoice(rows: readonly PastDue[]):
  Map<string, Fils> {
  return new Map(rows.map((x) => [x.invoiceId, x.owed]));
}

/** What W1's banner and W2's renewal list read: the past-due amount
 * of one client (fils) and its invoices, oldest first. */
export function pastDueOfClient(b: Books, clientId: string):
  { total: Fils; items: readonly PastDue[] } {
  const items = b.pastDue.filter((x) => x.clientId === clientId);
  return { total: fils(items.reduce((n, x) => n + x.owed, 0n)), items };
}

/** The same for one policy (W2's renewal list). */
export function pastDueOfPolicy(b: Books, policyId: string): Fils {
  return fils(b.pastDue.filter((x) => x.policyId === policyId)
    .reduce((n, x) => n + x.owed, 0n));
}

export interface LineCash {
  line: Line;
  billed: Fils;
  collected: Fils;
  credited: Fils;
  outstanding: Fils;
  /** Collected less credits given back. */
  net: Fils;
}

/** Cash flow by line of business, from broker records only. */
export function cashByLine(b: Books): LineCash[] {
  const lines: readonly Line[] = b.invoices.some((v) =>
    v.line === "property") ? [...LINES, "property"] : LINES;
  return lines.map((line) => {
    const mine = b.invoices.filter((v) => v.line === line && !v.credit);
    const billed = mine.reduce((n, v) => n + v.inv.totalFils, 0n);
    const collected = mine.reduce((n, v) => n + v.paid, 0n);
    const credited = b.credits.filter((c) => c.line === line)
      .reduce((n, c) => n + c.total, 0n);
    const outstanding = mine.reduce((n, v) => n + v.owed, 0n);
    return { line, billed: fils(billed), collected: fils(collected),
      credited: fils(credited), outstanding: fils(outstanding),
      net: fils(collected - credited) };
  });
}

/** The shared vocabulary of docs/briefs/BROKER-STATES.md, "Premium
 * and payment". `refunded` is never produced: this demo gives credit
 * notes, it does not move money back. */
export type PremiumState = "invoiced" | "link-sent" | "paid" |
  "part-paid" | "overdue" | "credited" | "refunded";

const hasOpenLink = (b: Books, v: InvoiceView, own: BkPrem): boolean =>
  own.links.some((l) => l.invoiceId === v.inv.id && l.paidOn === null) ||
  b.book.paymentLinks.some((l) => l.invoiceId === v.inv.id &&
    (l.status === "sent" || l.status === "opened"));

export function premiumStateOf(b: Books, v: InvoiceView, own: BkPrem):
  PremiumState {
  if (v.credit || closed(v.inv.status)) return "credited";
  if (v.owed === 0n) return "paid";
  if (v.pastDue > 0n) return "overdue";
  if (v.paid > 0n) return "part-paid";
  return hasOpenLink(b, v, own) ? "link-sent" : "invoiced";
}

/** Paid in full, or (with a plan) the first instalment paid: it makes
 * the certificate available and enables "Send app invite" (W15a). */
export function paidEnough(v: InvoiceView): boolean {
  if (v.credit || closed(v.inv.status)) return false;
  if (v.owed === 0n) return true;
  return v.plan !== null && v.plan.instalments[0]?.paid === true;
}

/** The certificate and the app invite for a policy: the premium
 * invoice of its term is paid enough. */
export function certificateAvailable(b: Books, policyId: string): boolean {
  const v = b.invoices.find((x) => x.inv.policyId === policyId &&
    x.inv.kind === "premium");
  return v !== undefined && paidEnough(v);
}

export type Seat = "gm" | "manager" | "employee" | "hr";

export interface Waiting {
  seat: Seat;
  invoiceId: string;
  clientId: string;
  /** What the seat does next, in plain words. */
  next: string;
}

/** Pending premium work for a seat (the Homes list it): the back
 * office (hr) chases overdue invoices; a producer (employee) calls
 * the client about an overdue premium; the sales manager and the
 * principal broker see the late ones in total. */
export function waitingFor(b: Books, seat: Seat): Waiting[] {
  const next = seat === "hr" ? "Chase the payment"
    : seat === "employee" ? "Call the client about the overdue premium"
      : "Overdue premium on the book";
  return b.pastDue.map((x) => ({ seat, invoiceId: x.invoiceId,
    clientId: x.clientId, next }));
}
