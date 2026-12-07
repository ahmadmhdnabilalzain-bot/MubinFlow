import type { Role } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Words of the cash reimbursement and total loss screens. English
 * only: Arabic is parked by the owner, so the Arabic table reuses the
 * English words (same keys, same {placeholders}) until it is written.
 */
export const EN = {
  "demo.line": "Demo: the claims desk, the PDF packet and the " +
    "messages are simulated with fictional data.",
  "view.only": "This seat can read the claim but not change it.",

  "rb.title": "Cash reimbursement",
  "rb.elig.h": "Can the client be paid back in cash?",
  "rb.agreement.q": "Did the insurer agree before the repair started?",
  "rb.agreement.yes": "Yes, the insurer agreed first",
  "rb.agreement.no": "No agreement was given",
  "rb.ok": "Eligible",
  "rb.not": "Not eligible",
  "rb.list.h": "Documents the insurer needs",
  "rb.list.lede": "Submit stays blocked until every document is in.",
  "rb.have": "Received",
  "rb.missing": "Missing",
  "rb.mark": "Mark received",
  "rb.unmark": "Mark missing",
  "rb.left": "{n} of {total} documents still missing",
  "rb.complete": "All {total} documents are in",
  "rb.submit": "Send packet to the insurer's claims desk",
  "rb.blocked": "Blocked: {list}",
  "rb.ineligible": "Blocked: the policy does not allow this claim to be " +
    "paid back in cash",
  "rb.sent": "Packet sent to {insurer}",
  "rb.ref": "Tracking reference",
  "rb.sentOn": "Sent {date} by {who}",
  "rb.undo": "Take back the submission",
  "rb.packet.h": "Claim packet",
  "rb.packet.lede": "One PDF with the claim, the policy terms and the " +
    "document list. It is made on this page and goes nowhere else.",
  "rb.packet.file": "Download the packet (PDF)",
  "rb.desk": "Claims desk",
  "rb.facts.h": "The claim",

  "rb.state.documents-needed": "Documents needed",
  "rb.state.documents-complete": "Documents complete",
  "rb.state.packet-sent": "Packet sent",
  "rb.state.insurer-reviewing": "Insurer reviewing",
  "rb.state.paid": "Paid",
  "rb.state.declined": "Declined",
  "rb.next.h": "Next step",
  "rb.next.documents-needed": "The claims officer collects the missing " +
    "documents.",
  "rb.next.documents-complete": "The claims officer sends the packet " +
    "to the insurer's claims desk.",
  "rb.next.packet-sent": "Waiting for the insurer's claims desk to " +
    "answer (simulated).",
  "rb.next.insurer-reviewing": "Waiting for the insurer's decision " +
    "(simulated).",
  "rb.next.paid": "The insurer paid the claim. Tell the client.",
  "rb.next.declined": "The insurer declined. The claims officer tells " +
    "the client why; the history stays on the claim.",
  "rb.reply.h": "The insurer's answer",
  "rb.reply.lede": "Demo: record what the insurer's desk answered. " +
    "It is its own step, with its own date.",
  "rb.reply.reviewing": "Insurer is reviewing",
  "rb.reply.paid": "Insurer paid",
  "rb.reply.declined": "Insurer declined",
  "rb.reply.on": "{state} on {date}",

  "tl.title": "Total loss",
  "tl.state.valuation": "Valuation",
  "tl.state.checklist": "Checklist",
  "tl.state.settled": "Settled",
  "tl.state.closed": "Closed",
  "tl.next.h": "Next step",
  "tl.next.valuation": "The claims officer checks the valuation and " +
    "starts the checklist.",
  "tl.next.checklist": "The claims officer finishes the checklist, " +
    "then settles.",
  "tl.next.settled": "The claims officer follows up the replacement " +
    "vehicle lead and closes the claim.",
  "tl.next.closed": "The claim is closed.",
  "tl.close": "Close the claim",
  "tl.closed": "Closed {date} by {who}",
  "tl.calc.h": "Payout calculator",
  "tl.calc.lede": "Insured value, less depreciation for the vehicle's " +
    "age, less the excess. Every step is shown.",
  "tl.age": "Vehicle age",
  "tl.ageYears": "{n} years ({year} model)",
  "tl.floored": "The deductions are larger than the value, so the " +
    "payout is nil.",
  "tl.why": "Why this figure",
  "tl.why.text": "Payout = insured value − depreciation − excess. " +
    "Depreciation is the policy's rate for a vehicle this age. Each " +
    "amount is rounded half up to the nearest fils.",
  "tl.fin.q": "Is the vehicle financed?",
  "tl.fin.by": "The policy records a finance company: {company}.",
  "tl.fin.yes": "Financed",
  "tl.fin.no": "Not financed",
  "tl.list.h": "Before the claim can be settled",
  "tl.list.lede": "Settle stays blocked until every item is done.",
  "tl.done": "Done",
  "tl.open": "Still to do",
  "tl.mark": "Mark done",
  "tl.unmark": "Mark not done",
  "tl.settle": "Mark the claim settled",
  "tl.blocked": "Blocked: {list}",
  "tl.settled": "Settled {date} by {who}",
  "tl.undo": "Take back the settlement",
  "tl.refund.h": "Unused premium on the old policy",
  "tl.refund.lede": "Cover counts up to and including the day of " +
    "settlement; the rest of the premium is worked out by days.",
  "tl.refund.days": "{unused} of {total} days unused",
  "tl.refund.amount": "Unused premium",
  "tl.refund.choice": "What to do with it",
  "tl.refund.refund": "Refund to the client",
  "tl.refund.transfer": "Transfer to the replacement policy",
  "tl.lead.h": "Replacement vehicle lead",
  "tl.lead.text": "A high priority lead was created to insure the " +
    "replacement vehicle for {client}.",
  "tl.lead.title": "Insure the replacement for {vehicle}",
  "tl.lead.priority": "High priority",
  "tl.lead.open": "Open the client",
  "tl.facts.h": "The claim",
  "tl.nolead": "The lead appears when the claim is marked settled.",
} as const;

export type WordKey = keyof typeof EN;

// Arabic is parked: the same words stand in until it is written.
export const AR: Record<WordKey, string> = { ...EN };

export type Vars = Readonly<Record<string, string | number>>;

export function fill(text: string, vars?: Vars): string {
  if (vars === undefined) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) =>
    vars[k] === undefined ? m : String(vars[k]));
}

export const sayIn = (lang: "en" | "ar") =>
  (k: WordKey, vars?: Vars): string =>
    fill((lang === "ar" ? AR : EN)[k], vars);

export const useSay = () => sayIn(useLocale().lang);

/** Who a step was done by, as a phrase (the seat, never a name). */
export const ROLE_WORD: Record<Role, string> = {
  gm: "the principal broker", manager: "the sales manager",
  employee: "the account handler", hr: "back office", it: "IT",
};
