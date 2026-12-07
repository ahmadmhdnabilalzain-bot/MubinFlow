import type { ClaimKind, ClaimState, MedicalClaimState }
  from "./source";
import { STAFF_WORD } from "../broker-claim-words";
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
export const SEARCH = same("Search claims");
export const CLIENT_LINE = same("Status for the client");
export const CLIENT_LINE_HINT = same("Read this line to the client. It " +
  "states the status only; it does not promise a payment date.");
export const HISTORY = same("Status history");
export const FOLLOW_UPS = same("Follow-up log");
export const DETAILS = same("Claim details");
export const CLAIMED_WHY = same("Claimed is the amount on the claim as " +
  "filed. Paid is what the administrator has settled, if anything.");
export const CLAIMED_WHY_PRE = same("Claimed is the amount on the " +
  "request as filed. Authorised amount is what the administrator has " +
  "agreed to, if anything.");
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
export const F_AUTHORISED = same("Authorised amount");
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
  submitted: same(STAFF_WORD.submitted),
  received: same(STAFF_WORD.received),
  "sent-to-tpa": same(STAFF_WORD["sent-to-tpa"]),
  "tpa-reviewing": same(STAFF_WORD["tpa-reviewing"]),
  accepted: same(STAFF_WORD.accepted),
  paid: same(STAFF_WORD.paid),
  declined: same(STAFF_WORD.declined),
  closed: same(STAFF_WORD.closed),
  authorised: same(STAFF_WORD.authorised),
  "more-information-needed": same(STAFF_WORD["more-information-needed"]),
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
  const outside: Record<string, string> = {
    tpa: "Administrator", client: "Client", insurer: "Insurer",
    garage: "Garage" };
  if (slot in outside) return outside[slot]!;
  const [prefix, num] = slot.split("-");
  return `${job[prefix ?? ""] ?? "Staff"} ${num ?? ""}`.trim();
}

/* The steps on the claim page: ours first, then the administrator's
   answer as its own step (simulated, with its own time). */
export const NEXT_H = same("What happens next");
export const ANSWER_H = same("Record the administrator's answer");
export const ANSWER_LEDE = same("Demo: the administrator's reply is " +
  "simulated. Press the one it gave. It is saved as its own step with " +
  "its own time.");
export const VIEW_ONLY = same("You can read this claim but not change it.");
export const WHO_NOW: Record<"handler" | "administrator" | "nobody", Pair> = {
  handler: same("Acts now: the handler."),
  administrator: same("Acts now: the administrator. Record its answer " +
    "below when it replies."),
  nobody: same("Nobody acts now. The claim is closed."),
};
export const MORE_INFO_NOTE = same("The administrator asked for more " +
  "information. The history is kept. The handler sends it on.");

/** The button for a step of ours, by the state it moves the claim to. */
export const OURS_BUTTON: Partial<Record<MedicalClaimState, Pair>> = {
  received: same("Mark as received"),
  "sent-to-tpa": same("Send to the administrator"),
  closed: same("Close the claim"),
};
export const RESEND_BUTTON = same("Send the information on");

/** The button for the administrator's answer, by the state it gives. */
export const ANSWER_BUTTON: Partial<Record<MedicalClaimState, Pair>> = {
  "tpa-reviewing": same("It is reviewing the claim"),
  accepted: same("It accepted the claim"),
  declined: same("It declined the claim"),
  "more-information-needed": same("It needs more information"),
  paid: same("It paid the claim"),
  authorised: same("It gave the pre-authorisation"),
};

/** The note stored with a step (shown in the status history). */
export const STEP_NOTE: Record<MedicalClaimState, Pair> = {
  submitted: same("Claim submitted."),
  received: same("The handler has the claim."),
  "sent-to-tpa": same("Sent to the administrator (simulated)."),
  "tpa-reviewing": same("The administrator is reviewing it (simulated)."),
  accepted: same("The administrator accepted it (simulated)."),
  paid: same("The administrator paid it (simulated)."),
  declined: same("The administrator declined it (simulated)."),
  closed: same("Claim closed."),
  authorised: same("The administrator gave the pre-authorisation " +
    "(simulated)."),
  "more-information-needed": same("The administrator asked for more " +
    "information (simulated)."),
};
