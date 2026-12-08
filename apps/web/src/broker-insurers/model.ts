import { fils, mulDiv, type Fils } from "@payroll/engine";
import { BROKER_TODAY, commissionRate, INSURERS, lineOf, vatOf,
  type Insurer }
  from "../broker-commission/source";
import type { Books } from "../broker-premiums/world";

/**
 * Premium remittance, worked out from the premium books. Pure: no
 * clock (the day is the data set's today), no module state. Every
 * figure is whole fils, from the engine.
 *
 * A broker collects the premium from its client and remits it to the
 * insurer IN FULL: the insurer pays the broker's commission on its own
 * statement (CM1/BO1), so nothing is kept back at remittance. One
 * RemitLine is one event on a policy: a client payment (the share of it
 * that is net premium) or a credit note (a cancellation or a deleted
 * member), signed. For every insurer
 *     still to remit = collected - remitted.
 * `commission` and `vat` on a line are a REFERENCE only: what the
 * insurer pays on its statement for that line. They are never deducted
 * and never posted by a remittance.
 */
export interface RemitLine {
  /** Stable: `<kind>:<payment, receipt or invoice id>`. */
  id: string;
  insurerId: string;
  policyId: string;
  policyNo: string;
  clientId: string;
  /** ISO day of the payment or the credit note. */
  date: string;
  kind: "receipt" | "credit";
  /** The receipt or credit note number the line comes from. */
  refNo: string;
  /** Net premium collected (negative for a credit). */
  collected: Fils;
  /** Reference: commission the insurer pays on its statement. */
  commission: Fils;
  /** Reference: 5% VAT on that commission. */
  vat: Fils;
  rateBps: bigint;
}

const abs = (n: bigint): bigint => (n < 0n ? -n : n);
const signed = (n: bigint, like: bigint): Fils =>
  fils(like < 0n ? -abs(n) : abs(n));

export const insurerOf = (id: string): Insurer | undefined =>
  INSURERS.find((i) => i.id === id);

/** The commission terms of the data: the insurer's rate for the line. */
export function commissionOn(collected: Fils, rateBps: bigint):
  { commission: Fils; vat: Fils } {
  const c = mulDiv(fils(abs(collected)), rateBps, 10000n, "HALF_UP");
  return { commission: signed(c, collected),
    vat: signed(vatOf(c), collected) };
}

function line(b: Books, x: Pick<RemitLine, "id" | "policyId" | "date" |
  "kind" | "refNo" | "clientId">, collected: Fils): RemitLine | null {
  const p = b.book.policies.find((q) => q.id === x.policyId);
  if (p === undefined || collected === 0n) return null;
  const ins = insurerOf(p.insurerId);
  const rateBps = ins === undefined ? 0n : commissionRate(ins, lineOf(p));
  const { commission, vat } = commissionOn(collected, rateBps);
  return { ...x, insurerId: p.insurerId, policyNo: p.policyNo,
    collected, commission, vat, rateBps };
}

/**
 * Every remittance line of the books, oldest first. A payment on an
 * invoice is split in the invoice's own proportion of net to total, by
 * running total, so the lines of a paid invoice add up to its net
 * premium to the fil. A broker fee invoice is the broker's own income
 * and never remitted; a policy outside the data set has no insurer and
 * is left out.
 */
export function remitLines(b: Books): RemitLine[] {
  const out: RemitLine[] = [];
  const view = new Map(b.invoices.map((v) => [v.inv.id, v]));
  const paid: { id: string; invoiceId: string; amount: Fils; date: string;
    refNo: string }[] = [
    ...b.book.payments.map((x) => ({ id: x.id, invoiceId: x.invoiceId,
      amount: x.amountFils, date: x.at.slice(0, 10), refNo: x.id })),
    ...b.receipts.map((r) => ({ id: r.no, invoiceId: r.invoiceId,
      amount: r.amount, date: r.on, refNo: r.no }))];
  paid.sort((a, c) => a.date.localeCompare(c.date) ||
    a.id.localeCompare(c.id));
  const cum = new Map<string, bigint>();
  for (const x of paid) {
    const v = view.get(x.invoiceId);
    if (v === undefined || v.credit || v.inv.kind === "broker_fee" ||
      v.inv.policyId === undefined || v.inv.totalFils <= 0n) continue;
    const before = cum.get(v.inv.id) ?? 0n;
    const after = before + x.amount;
    cum.set(v.inv.id, after);
    const at = (n: bigint): bigint => mulDiv(fils(n), v.inv.netFils,
      v.inv.totalFils, "HALF_UP");
    const l = line(b, { id: `receipt:${x.id}`, policyId: v.inv.policyId,
      date: x.date, kind: "receipt", refNo: x.refNo,
      clientId: v.inv.clientId }, fils(at(after) - at(before)));
    if (l !== null) out.push(l);
  }
  for (const v of b.invoices) {
    if (!v.credit || v.inv.kind === "broker_fee" ||
      v.inv.policyId === undefined || v.inv.issuedOn > b.book.today) continue;
    const l = line(b, { id: `credit:${v.inv.id}`, policyId: v.inv.policyId,
      date: v.inv.issuedOn, kind: "credit", refNo: v.inv.invoiceNo,
      clientId: v.inv.clientId }, v.inv.netFils);
    if (l !== null) out.push(l);
  }
  for (const c of b.credits) {
    const l = line(b, { id: `credit:${c.no}`, policyId: c.policyId,
      date: c.on, kind: "credit", refNo: c.no, clientId: c.clientId },
    fils(-c.net));
    if (l !== null) out.push(l);
  }
  return out.sort((a, c) => a.date.localeCompare(c.date) ||
    a.id.localeCompare(c.id));
}

export interface Remittance {
  id: string;
  /** REM-001: gapless, in the order they were prepared. */
  no: string;
  insurerId: string;
  /** YYYY-MM. */
  month: string;
  lineIds: readonly string[];
  /** The premium remitted in full: also the amount paid. */
  collected: Fils;
  /** Reference only (paid by the insurer on its statement). */
  commission: Fils;
  vat: Fils;
  preparedBy: string;
  preparedOn: string;
  releasedBy: string | null;
  releasedOn: string | null;
}

export const monthOf = (iso: string): string => iso.slice(0, 7);

/** Months before the demo's own month were remitted in the past: the
 * simulated history. The demo month and later are still open. */
export const openFrom = (): string => monthOf(BROKER_TODAY);

export interface Totals {
  collected: Fils;
  /** Reference only: never deducted from what is remitted. */
  commission: Fils;
  vat: Fils;
}

export function totalsOf(ls: readonly RemitLine[]): Totals {
  const sum = (f: (l: RemitLine) => bigint): Fils =>
    fils(ls.reduce((n, l) => n + f(l), 0n));
  const commission = sum((l) => l.commission);
  const vat = sum((l) => l.vat);
  return { collected: sum((l) => l.collected), commission, vat };
}

export interface InsurerAccount extends Totals {
  insurer: Insurer;
  lines: readonly RemitLine[];
  /** Lines of months before the open month: remitted in the past. */
  history: Totals;
  /** Paid out: the history and the released remittances. */
  remitted: Fils;
  /** Only the released remittances: what these books carry (2010). */
  inBooks: Fils;
  /** Prepared and waiting for the principal broker's release. */
  waiting: Fils;
  /** collected - remitted (the prepared ones are still to be released). */
  toRemit: Fils;
  remittances: readonly Remittance[];
  /** Open months with lines not in any remittance yet. */
  months: readonly string[];
}

const taken = (rs: readonly Remittance[]): Set<string> =>
  new Set(rs.flatMap((r) => r.lineIds));

export function accountOf(insurer: Insurer, all: readonly RemitLine[],
  rs: readonly Remittance[]): InsurerAccount {
  const lines = all.filter((l) => l.insurerId === insurer.id);
  const mine = rs.filter((r) => r.insurerId === insurer.id);
  const old = lines.filter((l) => monthOf(l.date) < openFrom());
  const history = totalsOf(old);
  const released = mine.filter((r) => r.releasedBy !== null);
  const t = totalsOf(lines);
  const inBooks = fils(released.reduce((n, r) => n + r.collected, 0n));
  const remitted = fils(history.collected + inBooks);
  const waiting = fils(mine.filter((r) => r.releasedBy === null)
    .reduce((n, r) => n + r.collected, 0n));
  const used = taken(mine);
  const months = [...new Set(lines.filter((l) =>
    monthOf(l.date) >= openFrom() && !used.has(l.id))
    .map((l) => monthOf(l.date)))].sort();
  return { ...t, insurer, lines, history, remitted, inBooks, waiting,
    toRemit: fils(t.collected - remitted), remittances: mine, months };
}

export function accountsOf(all: readonly RemitLine[],
  rs: readonly Remittance[]): InsurerAccount[] {
  return INSURERS.map((i) => accountOf(i, all, rs))
    .filter((a) => a.lines.length > 0);
}

/** The lines a remittance for this insurer and month would carry. */
export function openLinesOf(all: readonly RemitLine[],
  rs: readonly Remittance[], insurerId: string, month: string):
  RemitLine[] {
  const used = taken(rs.filter((r) => r.insurerId === insurerId));
  return all.filter((l) => l.insurerId === insurerId &&
    monthOf(l.date) === month && monthOf(l.date) >= openFrom() &&
    !used.has(l.id));
}

/** The figures a prepared remittance fixes (it stores them). */
export function remittanceFrom(ls: readonly RemitLine[]): Pick<Remittance,
  "lineIds" | "collected" | "commission" | "vat"> {
  const t = totalsOf(ls);
  return { lineIds: ls.map((l) => l.id), collected: t.collected,
    commission: t.commission, vat: t.vat };
}
