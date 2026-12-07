import { fils, type Fils } from "@payroll/engine";
import {
  payeeStatements, PAYEE_WORD, type Payee, type PayeeStatement,
  type StatementCheck,
} from "../broker-commission/model";
import type { BrokerBook, SlotTarget } from "../broker-commission/source";
import type { PayComLine, PaySlot } from "./state";

/**
 * The pure model of commission in pay (BK2). The split of each insurer
 * statement (broker-commission) gives every producer and account
 * handler a share; this maps each of the five to the roster person who
 * holds the slot and names what goes on that person's pay. No clock,
 * no screen; money is whole fils.
 */
export const PAY_SLOTS: readonly PaySlot[] = ["PR-01", "PR-02", "PR-03",
  "AH-01", "AH-02"];

/**
 * The slot to its own roster person, five different people (the
 * sign-in map in broker-links/text.ts is for seats and shares people).
 * Motor producers are "Motor producer" on the broker roster; the
 * handlers are medical account handlers.
 */
export const SLOT_PERSON: Readonly<Record<PaySlot, string>> = {
  "PR-01": "emp-008", "PR-02": "emp-010", "PR-03": "emp-007",
  "AH-01": "emp-013", "AH-02": "emp-015" };

export const isPaySlot = (p: Payee): p is PaySlot =>
  (PAY_SLOTS as readonly string[]).includes(p);

export const EARNING_LABEL = "Commission";
export const MONTH = "2026-10";
export const MONTH_WORD = "October";

/** One line per person: the split amount and the lines behind it. */
export function commissionLines(payees: readonly PayeeStatement[])
  : PayComLine[] {
  const out: PayComLine[] = [];
  for (const slot of PAY_SLOTS) {
    const p = payees.find((x) => x.payee === slot);
    if (p === undefined || p.total <= 0n) continue;
    out.push({ slot, employeeId: SLOT_PERSON[slot],
      amount: Number(p.total), lines: p.lines.length });
  }
  return out;
}

export const linesOf = (book: BrokerBook, cs: readonly StatementCheck[])
  : PayComLine[] => commissionLines(payeeStatements(book, cs));

export const totalOf = (xs: readonly { amount: number }[]): Fils =>
  fils(BigInt(xs.reduce((n, x) => n + x.amount, 0)));

export const slotWord = (s: PaySlot): string => PAYEE_WORD(s);

// ------------------------------------------------------- performance

export interface PerfRow {
  slot: PaySlot;
  employeeId: string;
  role: "Producer" | "Account handler";
  /** Net premium written in the month and from January. */
  premiumMonth: Fils;
  premiumYtd: Fils;
  /** New policies sold (not renewals) in the month and from January. */
  soldMonth: number;
  soldYtd: number;
  /** Renewals kept (a policy that renews an earlier one). */
  keptMonth: number;
  keptYtd: number;
  /** Commission earned (the split) and what pay has taken so far. */
  earned: Fils;
  paid: Fils;
  target: SlotTarget;
}

const inMonth = (on: string, m: string): boolean => on.startsWith(m);
const inYear = (on: string, m: string): boolean =>
  on.slice(0, 4) === m.slice(0, 4) && on.slice(0, 7) <= m;

/**
 * Per producer and handler: what they wrote, sold and kept, and the
 * commission it earned, against the target. A producer is counted on
 * the policies they placed, a handler on the policies they service.
 * `paid` is the commission already added to pay.
 */
export function performance(book: BrokerBook,
  payees: readonly PayeeStatement[], targets: readonly SlotTarget[],
  paid: readonly { slot: PaySlot; amount: number }[],
  month: string = MONTH): PerfRow[] {
  return targets.flatMap((t): PerfRow[] => {
    if (!isPaySlot(t.slot)) return [];
    const slot = t.slot;
    const mine = book.policies.filter((p) => slot.startsWith("PR")
      ? p.producer === slot : p.handler === slot);
    let premiumMonth = 0n;
    let premiumYtd = 0n;
    const n = { sm: 0, sy: 0, km: 0, ky: 0 };
    for (const p of mine) {
      const renewal = p.renewsPolicyId !== undefined;
      if (inYear(p.issuedOn, month)) {
        premiumYtd += p.premiumFils;
        if (renewal) n.ky += 1; else n.sy += 1;
      }
      if (inMonth(p.issuedOn, month)) {
        premiumMonth += p.premiumFils;
        if (renewal) n.km += 1; else n.sm += 1;
      }
    }
    const earned = payees.find((x) => x.payee === slot)?.total ?? fils(0n);
    const took = paid.filter((x) => x.slot === slot)
      .reduce((a, x) => a + x.amount, 0);
    return [{ slot, employeeId: SLOT_PERSON[slot],
      role: slot.startsWith("PR") ? "Producer" : "Account handler",
      premiumMonth: fils(premiumMonth), premiumYtd: fils(premiumYtd),
      soldMonth: n.sm, soldYtd: n.sy, keptMonth: n.km, keptYtd: n.ky,
      earned, paid: fils(BigInt(took)), target: t }];
  });
}

/** Share of a target reached, as whole percent (0 for no target). */
export const attainment = (got: Fils, aim: Fils): number =>
  aim === 0n ? 0 : Number((got * 100n) / aim);
