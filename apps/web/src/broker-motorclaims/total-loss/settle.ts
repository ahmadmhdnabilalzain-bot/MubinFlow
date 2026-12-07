import { fils } from "@payroll/engine";
import {
  payout, ROUNDING_NOTE, unusedPremium, type Payout, type UnusedPremium,
} from "../../motorclaims";
import type { MotorCase, RecordedPayout } from "../reimburse/case";
import type { RefundChoice, ReplacementLead, TlSettlement, TlStamp }
  from "./state";

/** Everything the page shows for a total loss, worked out by the claims
 * logic (fils, half up) from the policy's terms. Pure. */
export interface TotalLossFigures {
  payout: Payout;
  unused: UnusedPremium;
}

/** The payout steps of a claim the data set already worked out: shown
 * as they are on record, in the same steps as the calculator. */
function recorded(r: RecordedPayout): Payout {
  return { steps: [
    { key: "insured-value", label: "Insured value",
      amount: r.insuredValueFils },
    { key: "depreciation",
      label: `Less depreciation at ${Number(r.depreciationBps) / 100}%`,
      amount: fils(-r.depreciationFils) },
    { key: "excess", label: "Less excess", amount: fils(-r.excessFils) },
    { key: "payout", label: "Payout", amount: r.payoutFils }],
  depreciationRateBps: Number(r.depreciationBps), payout: r.payoutFils,
  floored: false, roundingNote: ROUNDING_NOTE };
}

export function figures(k: MotorCase, settledOn: string): TotalLossFigures {
  const rec = k.seed?.motor?.payout;
  // The excess is the one the claim carries (none when the client was
  // not at fault and the policy charges it at fault only).
  const terms = k.excessApplied === null ? k.terms
    : { ...k.terms, excess: k.excessApplied };
  return { payout: rec === undefined ? payout(terms, k.ageYears)
    : recorded(rec), unused: unusedPremium(k.terms, settledOn) };
}

export const vehicleLabel = (k: MotorCase): string =>
  k.vehicle === null ? k.claimNo
    : `${k.vehicle.make} ${k.vehicle.model} ${k.vehicle.plate}`;

/** The high priority lead to insure the replacement vehicle. */
export function replacementLead(k: MotorCase, on: string): ReplacementLead {
  return { id: `broker-lead-${k.id}`, clientId: k.client.id,
    vehicle: vehicleLabel(k), priority: "high", createdOn: on,
    sourceClaimId: k.id };
}

/** The settlement record: the money as worked out today, and the lead. */
export function buildSettlement(k: MotorCase, stamp: TlStamp,
  refund: RefundChoice): TlSettlement {
  const f = figures(k, stamp.on);
  return { ...stamp, payout: f.payout.payout,
    unusedPremium: f.unused.amount, refund,
    lead: replacementLead(k, stamp.on) };
}
