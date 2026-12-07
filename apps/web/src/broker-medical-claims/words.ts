import type { ClaimKind, ClaimState, MedicalClaimState }
  from "@payroll/demo-data/broker/types";
import type { Lang } from "../i18n/types";

/**
 * Every word this module shows. Arabic is parked by the owner, so each
 * pair repeats the English until a native copy is written (the project's
 * fallback for a parked language). Never the word "approved": a claim is
 * accepted, authorised, paid or declined.
 */
export interface Pair { en: string; ar: string }

const same = (en: string): Pair => ({ en, ar: en });

export const pick = (p: Pair, lang: Lang): string =>
  lang === "ar" ? p.ar : p.en;

export const TITLE = same("Medical claims");
export const LEDE = same("Reimbursement claims and pre-authorisation " +
  "requests with the administrator. Demo: the administrator's replies " +
  "are simulated.");
export const BACK = same("All medical claims");
export const EMPTY = same("No medical claims are on file.");
export const SEARCH = same("Search claim, client, administrator");
export const CLIENT_LINE = same("Status for the client");
export const CLIENT_LINE_HINT = same("Read this line to the client. It " +
  "states the status only; it does not promise a payment date.");
export const HISTORY = same("Status history");
export const FOLLOW_UPS = same("Follow-up log");
export const DETAILS = same("Claim details");
export const CLAIMED_WHY = same("Claimed is the amount on the claim as " +
  "filed. Paid is what the administrator has settled, if anything.");
export const NO_FOLLOW_UPS = same("No follow-ups are logged.");
export const OVERDUE_BANNER = same("Follow-ups overdue");
export const OPEN_WORD = same("Open");
export const CLOSED_WORD = same("Closed");
export const COL_CLAIM = same("Claim");
export const COL_TYPE = same("Type");
export const COL_CLIENT = same("Client");
export const COL_TPA = same("Administrator");
export const COL_STATUS = same("Status");
export const COL_CLAIMED = same("Claimed");
export const COL_LAST = same("Last change");
export const F_CLAIMANT = same("Person treated");
export const F_INSURER = same("Insurer");
export const F_FACILITY = same("Facility");
export const F_FILED = same("Filed on");
export const F_PAID = same("Paid");
export const F_HANDLER = same("Handler");
export const F_STATUS = same("Status");
export const F_TYPE = same("Type");
export const F_CLIENT = same("Client");
export const F_ADMIN = same("Administrator");
export const FU_DUE = same("Due");
export const FU_DONE = same("Done");
export const FU_NOTE = same("Note");
export const FU_STATE = same("State");
export const NOT_PAID = same("Not yet");

export const KIND_WORD: Record<ClaimKind, Pair> = {
  medical_reimbursement: same("Reimbursement"),
  pre_auth: same("Pre-authorisation"),
  motor: same("Motor claim"),
};

export const STATUS_WORD: Record<MedicalClaimState, Pair> = {
  submitted: same("Submitted"),
  received: same("Received"),
  "sent-to-tpa": same("Sent to administrator"),
  "tpa-reviewing": same("Being reviewed"),
  accepted: same("Accepted"),
  paid: same("Paid"),
  declined: same("Declined"),
  closed: same("Closed"),
  authorised: same("Pre-authorisation given"),
  "more-information-needed": same("Information requested"),
};

/** The word for any state in a claim's history (shared vocabulary). */
export const statusWord = (s: ClaimState): Pair =>
  STATUS_WORD[s as MedicalClaimState] ?? same(s.replace(/-/g, " "));

/**
 * The one line a handler reads to the client. Says where the claim is,
 * never a date or a sum the insurer has not stated.
 */
export const CLIENT_WORDS: Record<MedicalClaimState, Pair> = {
  submitted: same("Claim submitted. Your handler checks it today."),
  received: same("We have your claim and are preparing it."),
  "sent-to-tpa": same("Your claim is with the administrator. We will " +
    "tell you when they reply."),
  "tpa-reviewing": same("The administrator is reviewing your claim."),
  accepted: same("Your claim has been accepted."),
  paid: same("The payment for your claim has been sent to you."),
  declined: same("The administrator has declined this claim. We will " +
    "explain the reason."),
  closed: same("This claim is closed."),
  authorised: same("The treatment has been pre-authorised."),
  "more-information-needed": same("The administrator has asked the " +
    "doctor for more information."),
};

/** A pre-authorisation request is worded as a request, not a claim. */
export const CLIENT_PRE_AUTH_SENT: Pair =
  same("Your pre-authorisation request is with the administrator.");

export const FOLLOW_STATE_WORD = {
  done: same("Done"),
  overdue: same("Overdue"),
  due: same("Due today"),
  later: same("Later"),
} as const;

/** A staff code (PR-02) as the job it names; the code is kept as a tail. */
export function handlerWord(slot: string): string {
  const job: Record<string, string> = {
    PB: "Principal broker", SM: "Sales manager", PR: "Producer",
    AH: "Account handler", BO: "Back office",
  };
  const [prefix, num] = slot.split("-");
  return `${job[prefix ?? ""] ?? "Staff"} ${num ?? ""}`.trim();
}
