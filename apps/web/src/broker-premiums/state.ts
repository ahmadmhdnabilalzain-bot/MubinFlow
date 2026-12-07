import type { Fils } from "@payroll/engine";
import type { Role } from "../demo/state";
import type { LinkMethod } from "./provider";

/**
 * The broker's premium steps taken in the demo: payment links made,
 * links paid (each makes a receipt) and instalment plans set up. One
 * slice, append only. Everything else on the page (invoices, payments,
 * plans of the data set) is read from the broker data set.
 */
export interface Stamp {
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
}

export interface BkLink {
  id: string;
  invoiceId: string;
  amount: Fils;
  /** The instalment this link pays, or null for the whole balance. */
  instalmentN: number | null;
  url: string;
  createdOn: string;
  createdBy: string;
  paidOn: string | null;
  method: LinkMethod | null;
}

export interface BkPlan {
  id: string;
  invoiceId: string;
  n: number;
  firstDue: string;
  /** The balance the plan was cut from, fixed when it was set up. */
  base?: Fils;
  on: string;
  by: string;
}

export interface BkPrem {
  links: BkLink[];
  plans: BkPlan[];
}

export interface BkPremSlice {
  bkPrem: BkPrem;
}

export type BkPremAction =
  | { type: "bkprem-link-new"; invoiceId: string; amount: Fils;
    instalmentN: number | null; url: string; stamp: Stamp }
  | { type: "bkprem-link-pay"; linkId: string; method: LinkMethod;
    stamp: Stamp }
  | { type: "bkprem-plan-new"; invoiceId: string; n: number;
    firstDue: string; base?: Fils; stamp: Stamp };

export const BKPREM_INITIAL: BkPremSlice = {
  bkPrem: { links: [], plans: [] } };

export const MAX_INSTALMENTS = 6;

export function reduceBkPrem<S extends BkPremSlice>(s: S,
  a: BkPremAction): S {
  const st = s.bkPrem;
  const put = (x: Partial<BkPrem>): S => ({ ...s,
    bkPrem: { ...st, ...x } });
  switch (a.type) {
    case "bkprem-link-new": {
      const dup = st.links.some((l) => l.invoiceId === a.invoiceId &&
        l.instalmentN === a.instalmentN && l.paidOn === null);
      if (dup || a.amount <= 0n) return s;
      return put({ links: [...st.links, { id:
        `lk-${String(st.links.length + 1).padStart(3, "0")}`,
      invoiceId: a.invoiceId, amount: a.amount,
      instalmentN: a.instalmentN, url: a.url, createdOn: a.stamp.on,
      createdBy: a.stamp.by, paidOn: null, method: null }] });
    }
    case "bkprem-link-pay": {
      const l = st.links.find((x) => x.id === a.linkId);
      if (l === undefined || l.paidOn !== null) return s;
      return put({ links: st.links.map((x) => x.id === a.linkId
        ? { ...x, paidOn: a.stamp.on, method: a.method } : x) });
    }
    case "bkprem-plan-new": {
      if (st.plans.some((p) => p.invoiceId === a.invoiceId) ||
        a.n < 2 || a.n > MAX_INSTALMENTS) return s;
      return put({ plans: [...st.plans, { id:
        `ip-own-${String(st.plans.length + 1).padStart(3, "0")}`,
      invoiceId: a.invoiceId, n: a.n, firstDue: a.firstDue,
      ...(a.base === undefined ? {} : { base: a.base }),
      on: a.stamp.on, by: a.stamp.by }] });
    }
  }
}
