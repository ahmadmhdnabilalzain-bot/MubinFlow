import type { Fils } from "@payroll/engine";
import { fils } from "@payroll/engine";
import type { BrokerBook, IsoDate } from "./source";
import {
  GROUP_ORDER, renewalRows, type RenewalGroup, type RenewalRow,
} from "./schedule";
import type {
  BrokerRenewalStore, ReminderLogRow, RenewalOutcome,
} from "./state";

/**
 * THE renewal count. One pure function reads the policies and the
 * renewal store and gives every figure any page shows about renewals:
 * Home's "due in 15, 30, 45 days", the bands on the renewals page, the
 * CRM overview's "Renewals due", the CRM renewals list and Client 360.
 * No page counts renewals any other way (the consistency test in
 * tests/unit/broker-renewal-consistency.test.ts holds them to it).
 *
 * Rules: a policy is an open renewal while it is in force and ends
 * within 90 days, or has lapsed, and has no recorded outcome. "Mark
 * renewed" and "Mark lost" close it and move it into `renewed` or
 * `lost`; closed policies are in no band.
 */

export interface RenewalCounts {
  /** Open renewals ending within 15, 30 and 45 days (cumulative). */
  within15: number;
  within30: number;
  within45: number;
  /** Each band on its own: d45 is 31 to 45 days, d30 16 to 30 ... */
  bands: Record<RenewalGroup, number>;
  lapsed: number;
  /** Every open renewal: the four day bands and the lapsed list. */
  open: number;
  /** In-force policies ending within 30 days with no renewal in hand. */
  atRisk: number;
  renewed: number;
  lost: number;
  /** Premium on the open renewals, whole fils. */
  openPremium: Fils;
}

/** Renewal states that mean a renewal is already in hand. */
const IN_HAND = ["renewal-quoted", "accepted", "paid"];

export const closedIds = (store: BrokerRenewalStore): ReadonlySet<string> =>
  new Set(store.outcomes.map((o) => o.policyId));

/** The reminders logged for one policy, oldest first. */
export const remindersOf = (store: BrokerRenewalStore, policyId: string)
  : ReminderLogRow[] =>
  store.reminders.filter((r) => r.policyId === policyId);

/** The recorded outcome of a policy's renewal, or null while open. */
export const outcomeOf = (store: BrokerRenewalStore, policyId: string)
  : RenewalOutcome | null =>
  store.outcomes.find((o) => o.policyId === policyId) ?? null;

export const outcomesOfClient = (store: BrokerRenewalStore,
  clientId: string): RenewalOutcome[] =>
  store.outcomes.filter((o) => o.clientId === clientId);

/**
 * The open renewals, as every page lists them. A reminder logged for a
 * policy turns its "due today" step into "sent", so the row, the log
 * and the messages page agree.
 */
export function openRenewals(book: BrokerBook, store: BrokerRenewalStore,
  today: IsoDate = book.today): RenewalRow[] {
  const closed = closedIds(store);
  return renewalRows(book, today, closed).map((r) => {
    if (remindersOf(store, r.policyId).length === 0) return r;
    return { ...r, reminders: r.reminders.map((x) => x.state === "due"
      ? { ...x, state: "sent" as const } : x) };
  });
}

/**
 * The count of a set of open rows and the outcomes recorded for the
 * same scope (the one counting function; callers filter both by
 * producer first when they want one producer's figures).
 */
export function countRows(rows: readonly RenewalRow[],
  outcomes: readonly RenewalOutcome[]): RenewalCounts {
  const bands = Object.fromEntries(GROUP_ORDER.map((g) =>
    [g, rows.filter((r) => r.group === g).length])) as
    Record<RenewalGroup, number>;
  const atRisk = rows.filter((r) => r.group !== "lapsed"
    && r.daysLeft >= 0 && r.daysLeft <= 30 && !IN_HAND.includes(r.state));
  return {
    within15: bands.d15,
    within30: bands.d15 + bands.d30,
    within45: bands.d15 + bands.d30 + bands.d45,
    bands, lapsed: bands.lapsed,
    open: bands.d15 + bands.d30 + bands.d45 + bands.lapsed,
    atRisk: atRisk.length,
    renewed: outcomes.filter((o) => o.outcome === "renewed").length,
    lost: outcomes.filter((o) => o.outcome === "lost").length,
    openPremium: fils(rows.reduce((n, r) => n + r.totalFils, 0n)),
  };
}

/** Book plus store to counts in one call: what a page that only needs
 * the figures reads. `producer` narrows both the rows and the outcomes
 * to one producer's policies. */
export function renewalCounts(book: BrokerBook, store: BrokerRenewalStore,
  producer?: string, today: IsoDate = book.today): RenewalCounts {
  const rows = openRenewals(book, store, today);
  if (producer === undefined) return countRows(rows, store.outcomes);
  const mine = new Set(book.policies.filter((p) => p.producer === producer)
    .map((p) => p.id));
  return countRows(rows.filter((r) => r.producer === producer),
    store.outcomes.filter((o) => mine.has(o.policyId)));
}
