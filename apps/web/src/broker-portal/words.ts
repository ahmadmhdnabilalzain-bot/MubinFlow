import type {
  Channel, ClaimKind, ClaimStatus, PaymentMethod,
} from "@payroll/demo-data/broker/types";
import type { KitTone } from "../ui/kit/tone";

/**
 * The client's words for what the data calls things. English only for
 * now (Arabic is parked by the owner). Plain and short: what is
 * happening to my claim, not what the insurer's system calls it.
 */

export const SIMULATED_NOTE =
  "Demo: messages, payment links and documents here are simulated "
  + "with sample data.";
export const PAY_NOTE =
  "Demo: payment links. Pay by card, wallet or instalments.";

export const CLAIM_STATUS: Record<ClaimStatus,
  { word: string; tone: KitTone; tell: string }> = {
  reported: { word: "Reported", tone: "info",
    tell: "Claim submitted. Your handler checks it today." },
  documents_pending: { word: "Documents needed", tone: "attention",
    tell: "We need a few documents from you to send it on." },
  submitted: { word: "Sent to insurer", tone: "info",
    tell: "Sent to the insurer. We will tell you when they reply." },
  in_review: { word: "Being reviewed", tone: "info",
    tell: "The insurer is looking at your claim." },
  accepted: { word: "Accepted", tone: "positive",
    tell: "The insurer has accepted your claim." },
  settled: { word: "Settled", tone: "positive",
    tell: "Your claim is paid." },
  declined: { word: "Declined", tone: "critical",
    tell: "The insurer declined it. Your handler can explain why." },
  closed: { word: "Closed", tone: "neutral",
    tell: "This claim is closed." },
  authorised: { word: "Treatment agreed", tone: "positive",
    tell: "The insurer has agreed to the treatment." },
  info_requested: { word: "More information needed", tone: "attention",
    tell: "The insurer asked for more information." },
};

export const CLAIM_KIND: Record<ClaimKind, string> = {
  motor: "Motor claim",
  medical_reimbursement: "Medical reimbursement",
  pre_auth: "Treatment agreement request",
};

export const CHANNEL_WORD: Record<Channel, string> = {
  call: "Call", sms: "SMS", email: "Email", whatsapp: "WhatsApp",
};

export const METHOD_WORD: Record<PaymentMethod, string> = {
  card: "Card", wallet: "Wallet", transfer: "Bank transfer",
  instalment: "Instalment",
};

export const POLICY_STATUS: Record<string,
  { word: string; tone: KitTone }> = {
  live: { word: "Active", tone: "positive" },
  lapsed: { word: "Ended", tone: "neutral" },
  cancelled: { word: "Cancelled", tone: "neutral" },
  renewed: { word: "Renewed", tone: "neutral" },
};

export const KIND_WORD: Record<string, string> = {
  motor_comprehensive: "Motor, comprehensive",
  motor_third_party: "Motor, third party",
  medical_individual: "Medical, individual",
  medical_family: "Medical, family",
  medical_group: "Medical, group",
};

/** "in 12 days", "today", "3 days ago". */
export function whenWords(days: number): string {
  if (days === 0) return "today";
  const n = Math.abs(days);
  const unit = `${n} day${n === 1 ? "" : "s"}`;
  return days > 0 ? `in ${unit}` : `${unit} ago`;
}
