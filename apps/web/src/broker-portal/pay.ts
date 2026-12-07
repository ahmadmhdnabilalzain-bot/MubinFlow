import type { BkPremAction, Stamp } from "../broker-premiums/state";
import { splitPlan } from "../broker-premiums/world";
import type { PortalAction } from "./actions";
import type { ClientScope, PortalInvoice } from "./scope";
import { fils, type Fils } from "@payroll/engine";

/**
 * What paying in the client's app does to the premium books (Demo:
 * nothing is charged). The client pays one of THEIR OWN invoices
 * (an id outside the household's scope does nothing), either the
 * whole balance, or one instalment: the next unpaid one of the plan,
 * or the first of a new plan of three when there is none yet. Each
 * step is a premium-book action, so the back office sees the same
 * payment, and the story keeps it across a reload.
 */
export const APP_INSTALMENTS = 3;

export interface PlanRow { n: number; dueOn: string; amountFils: Fils;
  paid: boolean }

/**
 * The plan the client would be on, shown BEFORE anything is paid: the
 * invoice's own plan when it has one, else the plan of three that
 * paying an instalment would set up, cut once from the balance. Pure:
 * it records nothing.
 */
export function planRows(inv: PortalInvoice, today: string): PlanRow[] {
  if (inv.instalments.length > 0) return [...inv.instalments];
  const first = inv.dueOn > today ? inv.dueOn : today;
  return splitPlan(fils(inv.dueFils), APP_INSTALMENTS, first)
    .map((x) => ({ ...x, paid: false }));
}

/** The next instalment still to pay, or null when all are paid. */
export const nextRow = (rows: readonly PlanRow[]): PlanRow | null =>
  rows.find((x) => !x.paid) ?? null;

type Pay = Extract<PortalAction, { type: "portal-pay" }>;

export function payActions(sc: ClientScope, a: Pay, stamp: Stamp,
  links: number): BkPremAction[] {
  const inv = sc.invoices.find((i) => i.id === a.invoiceId);
  if (inv === undefined || inv.dueFils <= 0n) return [];
  const url = (n: number): string =>
    `https://pay.demo.example/l/${String(n).padStart(3, "0")}-${
      inv.invoiceNo.slice(-5)}`;
  if (a.method !== "instalment" && inv.instalments.length > 0) {
    // Settling the rest of a plan pays each unpaid instalment, so the
    // plan rows, the paid total and what is owed keep adding up.
    return inv.instalments.filter((x) => !x.paid).map((x, k) =>
      ({ type: "bkprem-client-pay", invoiceId: inv.id,
        amount: x.amountFils, instalmentN: x.n, method: a.method,
        url: url(links + 1 + k), stamp }));
  }
  if (a.method !== "instalment") {
    return [{ type: "bkprem-client-pay", invoiceId: inv.id,
      amount: inv.dueFils, instalmentN: null, method: a.method,
      url: url(links + 1), stamp }];
  }
  const next = inv.instalments.find((x) => !x.paid);
  if (inv.instalments.length > 0) {
    return next === undefined ? [] : [{ type: "bkprem-client-pay",
      invoiceId: inv.id, amount: next.amountFils, instalmentN: next.n,
      method: "instalment", url: url(links + 1), stamp }];
  }
  const one = planRows(inv, stamp.on)[0];
  if (one === undefined) return [];
  return [{ type: "bkprem-plan-new", invoiceId: inv.id,
    n: APP_INSTALMENTS, firstDue: one.dueOn, base: fils(inv.dueFils),
    stamp },
  { type: "bkprem-client-pay", invoiceId: inv.id, amount: one.amountFils,
    instalmentN: 1, method: "instalment", url: url(links + 1), stamp }];
}
