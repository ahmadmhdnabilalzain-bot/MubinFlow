import { fils, mulDiv, type Fils } from "@payroll/engine";
import { commissionRate, INSURERS, lineOf as commissionLine } from
  "../broker-commission/source";
import { diffDays, vatOf, type BrokerBook, type Policy } from "./source";
import type { BkCancel, BkPrem, CancelReason } from "./state";

/**
 * Cancelling a policy: the pro-rata refund of the unused premium and
 * the commission the insurer takes back. Pure; no clock (the cancel day
 * is an input). Whole fils, from the engine; VAT 5%.
 *
 *   days in the term  = start to end, both days counted
 *   days left         = cancel day to end (the cover ends on the cancel
 *                       day, so the days after it are unused)
 *   refund before VAT = net premium x days left / days in the term
 *   VAT               = 5% of that refund
 *   clawback          = the insurer's commission rate on that refund,
 *                       and the 5% VAT on that commission
 */
export const REASONS: readonly { id: CancelReason; label: string }[] = [
  { id: "sold-car", label: "Sold the car" },
  { id: "left-country", label: "Left the country" },
  { id: "replaced", label: "Replaced by another policy" },
  { id: "other", label: "Other reason" },
];

export const reasonWord = (r: CancelReason): string =>
  REASONS.find((x) => x.id === r)?.label ?? "Other reason";

export interface CancelFigures {
  term: number;
  left: number;
  refundNet: Fils;
  refundVat: Fils;
  refundTotal: Fils;
  rateBps: bigint;
  clawback: Fils;
  clawbackVat: Fils;
}

/** The figures for cancelling `p` with cover ending on `on`. The day is
 * held inside the term: before the start means all of it is unused. */
export function cancelFigures(p: Policy, on: string): CancelFigures {
  const term = Math.max(1, diffDays(p.start, p.end) + 1);
  const left = Math.max(0, Math.min(term, diffDays(on, p.end)));
  const refundNet = mulDiv(p.premiumFils, BigInt(left), BigInt(term),
    "HALF_UP");
  const refundVat = vatOf(refundNet);
  const ins = INSURERS.find((i) => i.id === p.insurerId);
  const rateBps = ins === undefined ? 0n
    : commissionRate(ins, commissionLine(p));
  const clawback = mulDiv(refundNet, rateBps, 10000n, "HALF_UP");
  return { term, left, refundNet, refundVat,
    refundTotal: fils(refundNet + refundVat), rateBps, clawback,
    clawbackVat: vatOf(clawback) };
}

/** A policy still in force may be cancelled, once. */
export function cancellable(p: Policy, own: BkPrem): boolean {
  return (p.status === "live" || p.status === "renewal-due") &&
    !(own.cancelled ?? []).some((c) => c.policyId === p.id);
}

/** The cancellation recorded for a policy, if any. */
export const cancellationOf = (own: BkPrem, policyId: string):
  BkCancel | undefined => (own.cancelled ?? []).find((c) =>
  c.policyId === policyId);

/** The data set with the story's cancellations: each cancelled policy
 * reads "cancelled" with its day and reason, for Home and Client 360.
 * Returns the book itself when there is none. */
export function withCancelled(book: BrokerBook, own: BkPrem): BrokerBook {
  const done = own.cancelled ?? [];
  if (done.length === 0) return book;
  const by = new Map(done.map((c) => [c.policyId, c]));
  return { ...book, policies: book.policies.map((p) => {
    const c = by.get(p.id);
    return c === undefined ? p : { ...p, status: "cancelled" as const,
      cancelledOn: c.on, cancelReason: reasonWord(c.reason) };
  }) };
}
