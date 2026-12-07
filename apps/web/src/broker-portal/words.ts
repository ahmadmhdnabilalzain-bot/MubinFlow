import type {
  Channel, ClaimKind, ClaimState, PaymentMethod,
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

export const CLAIM_STATUS: Record<ClaimState,
  { word: string; tone: KitTone; tell: string }> = {
  started: { word: "Draft", tone: "neutral",
    tell: "Your claim is started. Send it when you are ready." },
  submitted: { word: "Submitted", tone: "info",
    tell: "Claim submitted. Your handler checks it today." },
  received: { word: "With your handler", tone: "info",
    tell: "Your handler has your claim and is checking it." },
  "sent-to-insurer": { word: "Sent to insurer", tone: "info",
    tell: "Sent to the insurer. We will tell you when they reply." },
  "sent-to-tpa": { word: "Sent to insurer", tone: "info",
    tell: "Sent to the insurer's health administrator. We will tell "
      + "you when they reply." },
  registered: { word: "Registered", tone: "info",
    tell: "The insurer has registered your claim." },
  "surveyor-inspection": { word: "Inspection", tone: "info",
    tell: "A surveyor is inspecting the damage." },
  "repair-order-issued": { word: "Repair order issued", tone: "info",
    tell: "The repair order is issued to the garage." },
  "parts-ordered": { word: "Parts ordered", tone: "info",
    tell: "The garage has ordered the parts." },
  "in-repair": { word: "In repair", tone: "info",
    tell: "Your vehicle is being repaired." },
  "ready-for-collection": { word: "Ready to collect", tone: "positive",
    tell: "Your vehicle is ready to collect." },
  "documents-needed": { word: "Documents needed", tone: "attention",
    tell: "We need a few documents from you to send it on." },
  "documents-complete": { word: "Documents complete", tone: "info",
    tell: "We have all your documents. Next we send the claim." },
  "packet-sent": { word: "Sent to insurer", tone: "info",
    tell: "Your claim papers are with the insurer." },
  "insurer-reviewing": { word: "Being reviewed", tone: "info",
    tell: "The insurer is looking at your claim." },
  "tpa-reviewing": { word: "Being reviewed", tone: "info",
    tell: "The insurer's health administrator is looking at it." },
  accepted: { word: "Accepted", tone: "positive",
    tell: "The insurer has accepted your claim." },
  paid: { word: "Paid", tone: "positive",
    tell: "Your claim is paid." },
  valuation: { word: "Valuation", tone: "info",
    tell: "We are working out the value of your vehicle." },
  checklist: { word: "Papers needed", tone: "attention",
    tell: "A few papers are needed to settle your claim." },
  settled: { word: "Settled", tone: "positive",
    tell: "Your claim is settled." },
  declined: { word: "Declined", tone: "critical",
    tell: "The insurer declined it. Your handler can explain why." },
  "more-information-needed": { word: "More information needed",
    tone: "attention",
    tell: "The insurer asked for more information." },
  authorised: { word: "Treatment agreed", tone: "positive",
    tell: "The insurer has agreed to the treatment." },
  closed: { word: "Closed", tone: "neutral",
    tell: "This claim is closed." },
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
  placing: { word: "Being arranged", tone: "info" },
  "cover-confirmed": { word: "Cover confirmed", tone: "info" },
  issued: { word: "Policy ready", tone: "positive" },
  "renewal-due": { word: "Renewal due", tone: "attention" },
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
