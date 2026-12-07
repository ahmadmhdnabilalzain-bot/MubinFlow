import type { ConsentPurpose } from "@payroll/demo-data/broker/types";
import type { Channel, ConsentStatus, DocFlag } from "./model";

/**
 * Every word this page shows. English only: Arabic is parked by the
 * owner for the broker edition, so `ar` carries the same English text.
 * No compliance claims, no authority names, no "approved".
 */
export const PAGE_TITLE = "Audit and consent";
export const PAGE_LEDE = "What happened to broker records, each client's " +
  "consent answers, and the documents on file.";
export const DEMO_LINE = "Demo: consent answers, documents and sign-in " +
  "steps are simulated with fictional data. Nothing is sent to anyone.";
export const NOT_ON = "Audit and consent is not on for your company";
export const SIGNIN_LINE = "Demo: the rule is shown here. The sign-in " +
  "screen itself does not change on this page.";
export const ACTIVITY_LEDE = "The newest lines about broker records.";
export const CONSENT_LEDE = "Each client's latest answer for marketing, " +
  "call recording and data sharing. A change of mind is a new line; " +
  "the old one stays.";
export const DOCUMENTS_LEDE = "Copies on file for each client. Every file " +
  "is a sample.";
export const RECORD_BUTTON = "Record answer";

export const TABS = [
  { id: "activity", label: "Activity" },
  { id: "consent", label: "Consent" },
  { id: "documents", label: "Documents" },
  { id: "signin", label: "Sign-in" },
] as const;

export const PURPOSE_WORD: Record<ConsentPurpose, string> = {
  marketing: "marketing",
  call_recording: "call recording",
  data_sharing: "data sharing",
};

export const CHANNEL_WORD: Record<Channel | "in_person" | "web_form",
  string> = {
  call: "phone call", sms: "SMS", email: "email", whatsapp: "WhatsApp",
  in_person: "a visit to the office", web_form: "the web form",
};

export const STATUS_WORD: Record<ConsentStatus, string> = {
  given: "Given", withdrawn: "Withdrawn", none: "No answer on file",
};

export const DOC_WORD: Record<DocFlag, string> = {
  expired: "Expired", expiring: "Expires soon", ok: "Valid", none: "No date",
};

export const KIND_WORD: Record<string, string> = {
  registration_card: "Vehicle registration card",
  emirates_id: "Emirates ID",
  licence: "Driving licence",
  policy_schedule: "Policy schedule",
  certificate: "Certificate",
};

export const ROLE_WORD: Record<string, string> = {
  gm: "Principal broker", manager: "Sales team manager",
  employee: "Producer or account handler", hr: "HR", it: "IT",
};
