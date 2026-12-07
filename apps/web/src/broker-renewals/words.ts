import type { Channel, IsoDate } from "./source";
import type { RenewalState } from "./source";
import type { StatusTone } from "../ui/templates";
import type { Reminder, RenewalGroup, RenewalRow } from "./schedule";

/**
 * Words for the renewals page. English only: Arabic is parked by the
 * owner for the broker edition, so no Arabic text is written here.
 * Dates are read from ISO text (no Date object, so no clock).
 */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-11" reads "11 Dec 2026". */
export function dayText(iso: IsoDate): string {
  const [y, m, d] = iso.split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1] ?? m} ${y}`;
}

export const CHANNEL_WORD: Record<Channel, string> = {
  call: "Call", sms: "SMS", email: "Email", whatsapp: "WhatsApp",
};

export const GROUP_WORD: Record<RenewalGroup, string> = {
  d45: "45 days to go", d30: "30 days to go", d15: "15 days to go",
  later: "46 to 90 days to go", lapsed: "Lapsed",
};

export const PAGE_LEDE = "Policies ending in the next 90 days, and the " +
  "ones that have lapsed. Demo: reminders are simulated.";

export const GROUP_LEDE: Record<RenewalGroup, string> = {
  d45: "Ends in 31 to 45 days. The 45-day reminder has gone out or is " +
    "due today.",
  d30: "Ends in 16 to 30 days.",
  d15: "Ends in 15 days or less.",
  later: "Ends in 46 to 90 days. The first reminder is still to come.",
  lapsed: "Cover has ended and no renewal is in force.",
};

export const STATE_WORD: Record<Reminder["state"], string> = {
  sent: "Sent (simulated)", due: "Due today (simulated)",
  scheduled: "Scheduled",
};

export const STATE_TONE: Record<Reminder["state"], StatusTone> = {
  sent: "done", due: "warn", scheduled: "neutral",
};

/** The shared renewal states (BROKER-STATES), as the client's wording
 * for each. A waiting state never reads as done. */
export const RENEWAL_STATE_WORD: Record<RenewalState, string> = {
  "reminder-45": "Reminder 45 days out",
  "reminder-30": "Reminder 30 days out",
  "reminder-15": "Reminder 15 days out",
  "renewal-quoted": "Renewal quoted: waiting for the client to choose",
  accepted: "Accepted by the client: waiting for the producer to place it",
  paid: "Paid: waiting for the producer to issue the renewed policy",
  renewed: "Renewed",
  lapsed: "Lapsed",
};

/** Who acts next, by state. */
export const NEXT_WORD: Record<RenewalState, string> = {
  "reminder-45": "Waiting for the producer: start the renewal quotation.",
  "reminder-30": "Waiting for the producer: start the renewal quotation.",
  "reminder-15": "Waiting for the producer: start the renewal quotation.",
  "renewal-quoted": "Waiting for the client to accept an option.",
  accepted: "Waiting for the producer: place the renewal with the insurer.",
  paid: "Waiting for the producer: issue the renewed policy.",
  renewed: "Renewed: nothing waits.",
  lapsed: "Waiting for the producer: contact the client about renewing. " +
    "Cover has ended.",
};

/**
 * The page's own lines (headings, labels, the reminder log). English
 * only for now; a sentence that carries a date or count is a function.
 */
export const W = {
  title: "Renewals",
  byGroup: "Renewals by group",
  noneInGroup: "No policies in this group.",
  vehicleDue: (date: string): string =>
    `Vehicle registration due ${date}`,
  remindersBy: "Reminders by",
  reminderLog: "Reminder log",
  daysBefore: (n: number, date: string): string =>
    `${n} days before, ${date}`,
  startRenewal: "Start renewal quotation",
  closedLine: (renewed: number, lost: number): string =>
    `Closed here: ${renewed} renewed, ${lost} lost.`,
};

/** "Ends 11 Dec 2026, 45 days to go" or "Lapsed 15 days ago". */
export function whenText(r: RenewalRow): string {
  if (r.group === "lapsed") {
    const n = Math.max(0, -r.daysLeft);
    return `Lapsed ${n} day${n === 1 ? "" : "s"} ago (ended ${
      dayText(r.end)})`;
  }
  return `Ends ${dayText(r.end)}, ${r.daysLeft} day${
    r.daysLeft === 1 ? "" : "s"} to go`;
}
