import type { BkPremAction, Stamp } from "../broker-premiums/state";
import { splitPlan } from "../broker-premiums/world";
import type { PortalAction } from "./actions";
import type { ClientScope } from "./scope";
import { fils } from "@payroll/engine";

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

type Pay = Extract<PortalAction, { type: "portal-pay" }>;

export function payActions(sc: ClientScope, a: Pay, stamp: Stamp,
  links: number): BkPremAction[] {
  const inv = sc.invoices.find((i) => i.id === a.invoiceId);
  if (inv === undefined || inv.dueFils <= 0n) return [];
  const url = (n: number): string =>
    `https://pay.demo.example/l/${String(n).padStart(3, "0")}-${
      inv.invoiceNo.slice(-5)}`;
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
  const first = inv.dueOn > stamp.on ? inv.dueOn : stamp.on;
  const one = splitPlan(fils(inv.dueFils), APP_INSTALMENTS, first)[0];
  if (one === undefined) return [];
  return [{ type: "bkprem-plan-new", invoiceId: inv.id,
    n: APP_INSTALMENTS, firstDue: first, stamp },
  { type: "bkprem-client-pay", invoiceId: inv.id, amount: one.amountFils,
    instalmentN: 1, method: "instalment", url: url(links + 1), stamp }];
}
