import { DEMO_SENT } from "./remind";

/** The row actions' words (English only: Arabic is parked). */
export const A = {
  openClient: "Open client",
  openPolicy: "Open policy",
  sendReminder: "Send reminder",
  markRenewed: "Mark renewed",
  markLost: "Mark lost",
  startRenewal: "Start renewal quotation",
  demo: "Demo: reminders are simulated",
  sentToast: DEMO_SENT,
  renewedToast: "Marked renewed. Every renewal count has moved.",
  lostToast: "Marked lost. Every renewal count has moved.",
  lostTitle: "Why was this renewal lost?",
  reason: "Reason",
  pickReason: "Pick a reason",
  note: "Note (optional)",
  noteOther: "What was the reason?",
  confirmLost: "Confirm lost",
  cancel: "Cancel",
  reminderLog: "Reminder log",
  sentLine: (day: string, channel: string): string =>
    `Reminder sent on ${day} by ${channel}. ${DEMO_SENT}.`,
  outcomeRenewed: (day: string): string => `Renewed on ${day}.`,
  outcomeLost: (day: string, why: string): string =>
    `Lost on ${day}. Reason: ${why}.`,
  closedTitle: "Renewals closed",
  deskLede: "Demo: reminders are simulated. These are the same renewals " +
    "as Home and the Renewals page.",
  figOpen: "Due or lapsed", figD15: "Within 15 days",
  figD30: "Within 30 days", figD45: "Within 45 days",
  filterAll: "All open",
  colPolicy: "Policy", colInsurer: "Insurer", colEnds: "Ends",
  colRenewal: "Renewal",
  sectionTitle: "Renewals",
} as const;
