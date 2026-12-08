import type { Fils } from "@payroll/engine";

/**
 * A property claim a company starts in its app: fire, water damage,
 * theft or machinery breakdown. Staff move it on; the words say who
 * acts next and never claim an outcome the insurer has not given
 * (the insurer is a simulated outside system in the demo).
 */
export const CLAIM_KINDS = ["fire", "water", "theft", "machinery"] as const;
export type PropertyClaimKind = (typeof CLAIM_KINDS)[number];

export const CLAIM_STATUSES = ["reported", "adjuster-assigned",
  "assessed", "settled"] as const;
export type PropertyClaimStatus = (typeof CLAIM_STATUSES)[number];

export interface ClaimStep {
  status: PropertyClaimStatus;
  on: string;
  by: string;
}

export interface PropertyClaim {
  id: string;
  policyId: string;
  clientId: string;
  locationId: string;
  kind: PropertyClaimKind;
  lossOn: string;
  description: string;
  estimateFils: Fils;
  /** The photo files the company attached (names only, SAMPLE). */
  photos: readonly string[];
  status: PropertyClaimStatus;
  trail: readonly ClaimStep[];
  reportedBy: string;
}

export const claimId = (n: number): string =>
  `pclm-${String(n).padStart(3, "0")}`;

export const nextClaimStatus = (s: PropertyClaimStatus)
  : PropertyClaimStatus | null => {
  const i = CLAIM_STATUSES.indexOf(s);
  return CLAIM_STATUSES[i + 1] ?? null;
};

/** Why a claim cannot be sent yet, or null. */
export function claimProblem(c: { lossOn: string; description: string;
  photos: readonly string[]; locationId: string }, today: string,
start: string): string | null {
  if (c.locationId === "") return "Choose the location.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.lossOn)) return "Enter the day of " +
    "the loss as year-month-day.";
  if (c.lossOn > today) return "The day of the loss cannot be in the " +
    "future.";
  if (c.lossOn < start) return "The loss is before the policy started.";
  if (c.description.trim().length < 10) return "Say what happened, in " +
    "a sentence or two.";
  if (c.photos.length === 0) return "Add at least one photo.";
  return null;
}
