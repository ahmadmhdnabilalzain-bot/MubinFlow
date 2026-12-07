import type { ClaimState } from "../broker-medical-claims/source";

/**
 * The ONE word for every claim state (docs/briefs/BROKER-STATES.md).
 * `STAFF_WORD` is what the broker's staff read (lists, pages, desk);
 * `CLIENT_WORD` is what the client reads in the app. Every motor and
 * medical screen reads these two tables, so one state never has two
 * words. A state that waits on someone else never reads as done, and
 * the word "approved" is never used (accepted, authorised, paid).
 */
export const STAFF_WORD: Record<ClaimState, string> = {
  started: "Started",
  submitted: "Submitted",
  received: "Received",
  "sent-to-insurer": "Sent to the insurer",
  registered: "Registered by the insurer",
  "surveyor-inspection": "Surveyor inspection",
  "repair-order-issued": "Repair order issued",
  "parts-ordered": "Parts ordered",
  "in-repair": "In repair",
  "ready-for-collection": "Ready for collection",
  "documents-needed": "Documents needed",
  "documents-complete": "Documents complete",
  "packet-sent": "Packet sent to the insurer",
  "insurer-reviewing": "Insurer reviewing",
  paid: "Paid",
  declined: "Declined",
  valuation: "Valuation",
  checklist: "Checklist",
  settled: "Settled",
  closed: "Closed",
  "sent-to-tpa": "Sent to the administrator",
  "tpa-reviewing": "Administrator reviewing",
  accepted: "Accepted",
  "more-information-needed": "More information needed",
  authorised: "Pre-authorisation given",
};

/** The client's word for each state (shorter and kinder, one each). */
export const CLIENT_WORD: Record<ClaimState, string> = {
  started: "Draft",
  submitted: "Submitted",
  received: "With your handler",
  "sent-to-insurer": "Sent to insurer",
  registered: "Registered",
  "surveyor-inspection": "Inspection",
  "repair-order-issued": "Repair order issued",
  "parts-ordered": "Parts ordered",
  "in-repair": "In repair",
  "ready-for-collection": "Ready to collect",
  "documents-needed": "Documents needed",
  "documents-complete": "Documents complete",
  "packet-sent": "Sent to insurer",
  "insurer-reviewing": "Being reviewed",
  paid: "Paid",
  declined: "Declined",
  valuation: "Valuation",
  checklist: "Papers needed",
  settled: "Settled",
  closed: "Closed",
  "sent-to-tpa": "Sent to insurer",
  "tpa-reviewing": "Being reviewed",
  accepted: "Accepted",
  "more-information-needed": "More information needed",
  authorised: "Treatment agreed",
};

/** The staff word of every state as words-file entries under a prefix,
 * e.g. `...staffEntries("state.")` gives `"state.received": "Received"`.
 * Words files spread this so they never carry their own copy. */
export function staffEntries<P extends string>(prefix: P)
  : { [K in ClaimState as `${P}${K}`]: string } {
  const out: Record<string, string> = {};
  for (const k of Object.keys(STAFF_WORD) as ClaimState[]) {
    out[`${prefix}${k}`] = STAFF_WORD[k];
  }
  return out as { [K in ClaimState as `${P}${K}`]: string };
}
