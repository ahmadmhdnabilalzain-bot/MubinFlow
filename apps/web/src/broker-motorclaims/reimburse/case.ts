import type { Fils } from "@payroll/engine";
import type { MotorPolicyTerms } from "../../motorclaims";

/**
 * What the cash reimbursement and total loss screens take from the claim
 * page (W13a's `Loaded`), as narrow shapes: W13a's own value satisfies
 * them as it is, so this folder never imports the data package (web code
 * may do that only in a few listed files: boundaries.test.ts) and never
 * duplicates the policy terms W13a already worked out. The terms shown
 * here are the very terms of the rules banner above the screen.
 */
/** A total loss payout worked out and kept by the data set. */
export interface RecordedPayout {
  insuredValueFils: Fils; depreciationBps: bigint;
  depreciationFils: Fils; excessFils: Fils; payoutFils: Fils;
}

export interface SeedClaim {
  /** The claim's state in the data set (shared vocabulary). */
  status?: string;
  handler?: string;
  filedOn?: string;
  history?: readonly { status: string; at: string }[];
  /** Motor claims of the data set: documents and the money on record. */
  motor?: {
    /** "garage", "reimbursement" or "total-loss". */
    route?: string;
    /** The excess that applies to this claim (zero when the policy
     * charges it at fault only and the client was not at fault). */
    excessAppliedFils?: Fils;
    documents: readonly { kind: string; present: boolean }[];
    packetRef?: string;
    payout?: RecordedPayout;
  };
}

export interface LoadedIn {
  linked: {
    /** Null for a claim started in the intake form (no data-set row). */
    claim: ({ incidentOn: string; claimedFils: Fils;
      summary: string } & SeedClaim) | null;
    policy: { policyNo: string };
    client: { id: string; name: string };
    vehicle: { make: string; model: string; year: number;
      plate: string } | null;
    terms: MotorPolicyTerms;
    /** The finance company; null when not financed; absent: unknown. */
    financeCompany?: string | null;
    insurerName: string;
  };
  c: { id: string; claimNo: string;
    report: { date: string } | null };
}

/** One motor claim as the two screens read it. Pure: no clock, no state;
 * `today` is the demo clock, passed in. */
export interface MotorCase {
  id: string;
  claimNo: string;
  client: { id: string; name: string };
  policyNo: string;
  insurerName: string;
  /** The desk the packet is addressed to (simulated). */
  claimsDesk: string;
  vehicle: LoadedIn["linked"]["vehicle"];
  terms: MotorPolicyTerms;
  /** Loss date: the data set's, else the confirmed report's, else null. */
  lossDate: string | null;
  /** What was claimed, when the data set says. */
  claimed: Fils | null;
  summary: string | null;
  /** Whole years from the vehicle's model year to `today`. */
  ageYears: number;
  /** The finance company; null when not financed; undefined: unknown. */
  financeCompany: string | null | undefined;
  /** The excess this claim carries, when the data set says. */
  excessApplied: Fils | null;
  /** What the data set already says about the claim, if anything. */
  seed: SeedClaim | null;
}

export function motorCase(l: LoadedIn, today: string): MotorCase {
  const { linked: k, c } = l;
  const year = Number(today.slice(0, 4));
  return { id: c.id, claimNo: c.claimNo, client: k.client,
    policyNo: k.policy.policyNo, insurerName: k.insurerName,
    claimsDesk: `${k.insurerName} claims desk`, vehicle: k.vehicle,
    terms: k.terms,
    lossDate: k.claim?.incidentOn ?? c.report?.date ?? null,
    claimed: k.claim?.claimedFils ?? null,
    summary: k.claim?.summary ?? null,
    financeCompany: k.financeCompany,
    excessApplied: k.claim?.motor?.excessAppliedFils ?? null,
    seed: k.claim === null ? null : k.claim,
    ageYears: k.vehicle === null ? 0 : Math.max(0, year - k.vehicle.year) };
}
