import type { Fils } from "@payroll/engine";
import { fils } from "@payroll/engine";
import { diffDays, addDays } from "@payroll/demo-data/broker/dates";
import type {
  BrokerBook, BrokerClient, Channel, IsoDate, Insurer, Policy,
  Vehicle,
} from "@payroll/demo-data/broker/types";

/**
 * Renewal reminders for the broker (W2). Pure: the same book and the
 * same day give the same rows. Every reminder is derived from the
 * policy's end date and the demo's today, so nothing "fires": a
 * reminder is `sent` once its day has passed, `due` on its day and
 * `scheduled` before. Ids are stable (`rem-<policy>-<days>`).
 *
 * Simulated: the reminders go to the client's preferred channel and
 * nothing is sent from this page.
 */

/** Days before the end of cover on which a reminder goes out. */
export const REMINDER_DAYS = [45, 30, 15] as const;
export type ReminderDays = (typeof REMINDER_DAYS)[number];

export type ReminderState = "sent" | "due" | "scheduled";

export interface Reminder {
  id: string;
  policyId: string;
  daysBefore: ReminderDays;
  onDate: IsoDate;
  channel: Channel;
  state: ReminderState;
}

/** The list the page shows, in order. */
export type RenewalGroup = "d45" | "d30" | "d15" | "later" | "lapsed";

export const GROUP_ORDER: readonly RenewalGroup[] = [
  "d45", "d30", "d15", "later", "lapsed",
];

/** How far ahead the list looks (days to the end of cover). */
export const WINDOW_DAYS = 90;

export interface RenewalRow {
  policyId: string;
  policyNo: string;
  clientId: string;
  clientName: string;
  line: "motor" | "medical";
  planName: string;
  insurerName: string;
  end: IsoDate;
  /** Days from today to the end of cover; negative once lapsed. */
  daysLeft: number;
  group: RenewalGroup;
  totalFils: Fils;
  channel: Channel;
  reminders: readonly Reminder[];
  /** Motor only: the earliest registration expiry among the vehicles. */
  registrationDue: IsoDate | null;
}

/** The group a policy falls in, or null when it is not on the list. */
export function groupOf(daysLeft: number, lapsed: boolean): RenewalGroup
  | null {
  if (lapsed || daysLeft < 0) return "lapsed";
  if (daysLeft <= 15) return "d15";
  if (daysLeft <= 30) return "d30";
  if (daysLeft <= 45) return "d45";
  return daysLeft <= WINDOW_DAYS ? "later" : null;
}

const stateOf = (onDate: IsoDate, today: IsoDate): ReminderState => {
  const left = diffDays(today, onDate);
  if (left < 0) return "sent";
  return left === 0 ? "due" : "scheduled";
};

/** The reminder steps for one policy, earliest first in the list. */
export function remindersFor(p: Policy, channel: Channel,
  today: IsoDate): Reminder[] {
  return REMINDER_DAYS.map((days) => {
    const onDate = addDays(p.end, -days);
    return { id: `rem-${p.id}-${days}`, policyId: p.id, daysBefore: days,
      onDate, channel, state: stateOf(onDate, today) };
  });
}

/** Earliest registration expiry among the policy's vehicles, or null. */
export function registrationOf(p: Policy, vehicles: readonly Vehicle[])
  : IsoDate | null {
  const dates = p.vehicleIds.map((id) => vehicles.find((v) => v.id === id))
    .flatMap((v) => (v === undefined ? [] : [v.registrationExpiry]));
  return dates.length === 0 ? null : dates.reduce((a, b) => (a < b ? a : b));
}

const LINE = (p: Policy): RenewalRow["line"] =>
  p.kind.startsWith("motor") ? "motor" : "medical";

/**
 * The rows the renewals page lists: live policies ending within
 * WINDOW_DAYS, and every lapsed policy. Renewed and cancelled terms
 * are left out (they are history, not a renewal to do).
 */
export function renewalRows(book: BrokerBook, today: IsoDate = book.today)
  : RenewalRow[] {
  const client = (id: string): BrokerClient | undefined =>
    book.clients.find((c) => c.id === id);
  const insurer = (id: string): Insurer | undefined =>
    book.insurers.find((i) => i.id === id);
  const rows: RenewalRow[] = [];
  for (const p of book.policies) {
    if (p.status !== "live" && p.status !== "lapsed") continue;
    const daysLeft = diffDays(today, p.end);
    const group = groupOf(daysLeft, p.status === "lapsed");
    const c = client(p.clientId);
    if (group === null || c === undefined) continue;
    rows.push({ policyId: p.id, policyNo: p.policyNo, clientId: c.id,
      clientName: c.name, line: LINE(p), planName: p.planName,
      insurerName: insurer(p.insurerId)?.name ?? p.insurerId,
      end: p.end, daysLeft, group, totalFils: p.totalFils,
      channel: c.preferredChannel,
      reminders: remindersFor(p, c.preferredChannel, today),
      registrationDue: LINE(p) === "motor"
        ? registrationOf(p, book.vehicles) : null });
  }
  return rows.sort((a, b) => a.daysLeft - b.daysLeft
    || a.policyNo.localeCompare(b.policyNo));
}

export interface GroupTotal {
  group: RenewalGroup;
  count: number;
  premiumFils: Fils;
}

/** Each group's count and the premium on the policies in it. */
export function groupTotals(rows: readonly RenewalRow[]): GroupTotal[] {
  return GROUP_ORDER.map((group) => {
    const inGroup = rows.filter((r) => r.group === group);
    const premiumFils = fils(inGroup.reduce(
      (acc, r) => acc + r.totalFils, 0n));
    return { group, count: inGroup.length, premiumFils };
  });
}

/** Days from the end of a lapsed policy to today (zero or more). */
export const daysLapsed = (r: RenewalRow): number => Math.max(0, -r.daysLeft);

/**
 * The renewal state of a row, in the shared vocabulary (BROKER-STATES:
 * `reminder-45`, `reminder-30`, `reminder-15`, lapsed). A policy in the
 * 46 to 90 day band is still at `reminder-45`: its first reminder has
 * not gone out yet.
 */
export type RenewalState = "reminder-45" | "reminder-30" | "reminder-15"
  | "lapsed";

export function renewalStateOf(r: RenewalRow): RenewalState {
  if (r.group === "lapsed") return "lapsed";
  if (r.group === "d15") return "reminder-15";
  if (r.group === "d30") return "reminder-30";
  return "reminder-45";
}

/** The seat that acts next on a renewal (the producer or account
 * handler quotes the renewal; a lapse goes back to the producer). */
export const NEXT_ACTOR = "employee" as const;

/** Rows waiting for a seat. Only the producer's seat has renewal work;
 * other seats get an empty list. Used by the Home lists (J1). */
export function renewalsWaitingFor(rows: readonly RenewalRow[],
  seat: string): RenewalRow[] {
  return seat === NEXT_ACTOR ? rows.filter((r) => r.group !== "later"
    || r.daysLeft <= WINDOW_DAYS) : [];
}
