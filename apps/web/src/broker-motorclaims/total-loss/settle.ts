import { payout, unusedPremium, type Payout, type UnusedPremium }
  from "../../motorclaims";
import type { MotorCase } from "../reimburse/case";
import type { RefundChoice, ReplacementLead, TlSettlement, TlStamp }
  from "./state";

/** Everything the page shows for a total loss, worked out by the claims
 * logic (fils, half up) from the policy's terms. Pure. */
export interface TotalLossFigures {
  payout: Payout;
  unused: UnusedPremium;
}

export function figures(k: MotorCase, settledOn: string): TotalLossFigures {
  return { payout: payout(k.terms, k.ageYears),
    unused: unusedPremium(k.terms, settledOn) };
}

export const vehicleLabel = (k: MotorCase): string =>
  k.vehicle === null ? k.claim.claimNo
    : `${k.vehicle.make} ${k.vehicle.model} ${k.vehicle.plate}`;

/** The high priority lead to insure the replacement vehicle. */
export function replacementLead(k: MotorCase, on: string): ReplacementLead {
  return { id: `broker-lead-${k.claim.id}`, clientId: k.client.id,
    vehicle: vehicleLabel(k), priority: "high", createdOn: on,
    sourceClaimId: k.claim.id };
}

/** The settlement record: the money as worked out today, and the lead. */
export function buildSettlement(k: MotorCase, stamp: TlStamp,
  refund: RefundChoice): TlSettlement {
  const f = figures(k, stamp.on);
  return { ...stamp, payout: f.payout.payout,
    unusedPremium: f.unused.amount, refund,
    lead: replacementLead(k, stamp.on) };
}
