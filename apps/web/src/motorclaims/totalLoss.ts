/* Total loss: payout steps, unused premium and the checklist. */
import { daysBetween, fils, mulDiv, parseIsoDate } from "@payroll/engine";
import type { Fils } from "@payroll/engine";
import { buildChecklist, type ChecklistItem } from "./reimbursement";
import {
  MotorClaimError, type ClaimDocs, type DepreciationBand,
  type MotorPolicyTerms,
} from "./types";

/** Every amount rounds half up to the nearest fils. */
export const ROUNDING_NOTE =
  "Each amount is rounded half up to the nearest fils.";

export interface PayoutStep {
  readonly key: "insured-value" | "depreciation" | "excess" | "payout";
  readonly label: string;
  /** Signed: deductions are negative. */
  readonly amount: Fils;
}

export interface Payout {
  readonly steps: PayoutStep[];
  readonly depreciationRateBps: number;
  readonly payout: Fils;
  /** True when deductions exceeded the value and payout was set to 0. */
  readonly floored: boolean;
  readonly roundingNote: string;
}

/** Rate of the band with the highest start age at or below `age`. */
export function depreciationRateBps(
  table: readonly DepreciationBand[],
  ageYears: number,
): number {
  let rate = 0;
  let from = -1;
  for (const b of table) {
    if (b.rateBps < 0 || b.rateBps > 10000) {
      throw new MotorClaimError("Depreciation rate must be 0 to 10000");
    }
    if (b.fromAgeYears <= ageYears && b.fromAgeYears > from) {
      from = b.fromAgeYears;
      rate = b.rateBps;
    }
  }
  return rate;
}

export function payout(
  terms: MotorPolicyTerms,
  vehicleAgeYears: number,
): Payout {
  if (!Number.isInteger(vehicleAgeYears) || vehicleAgeYears < 0) {
    throw new MotorClaimError("Vehicle age must be whole years, 0 or more");
  }
  if (terms.insuredValue < 0n || terms.excess < 0n) {
    throw new MotorClaimError("Insured value and excess cannot be negative");
  }
  const rate = depreciationRateBps(terms.depreciation, vehicleAgeYears);
  const dep = mulDiv(terms.insuredValue, BigInt(rate), 10000n, "HALF_UP");
  const raw = terms.insuredValue - dep - terms.excess;
  const floored = raw < 0n;
  const total = fils(floored ? 0n : raw);
  return {
    steps: [
      { key: "insured-value", label: "Insured value",
        amount: terms.insuredValue },
      { key: "depreciation",
        label: `Less depreciation at ${rate / 100}%`,
        amount: fils(-dep) },
      { key: "excess", label: "Less excess", amount: fils(-terms.excess) },
      { key: "payout", label: "Payout", amount: total },
    ],
    depreciationRateBps: rate,
    payout: total,
    floored,
    roundingNote: ROUNDING_NOTE,
  };
}

export interface UnusedPremium {
  readonly totalDays: number;
  readonly usedDays: number;
  readonly unusedDays: number;
  readonly amount: Fils;
  readonly roundingNote: string;
}

/** Pro rata by days. Cover counts up to and including `settledOn`;
    both policy dates count in full. */
export function unusedPremium(
  terms: MotorPolicyTerms,
  settledOn: string,
): UnusedPremium {
  parseIsoDate(settledOn, "settledOn");
  const totalDays = daysBetween(terms.startDate, terms.endDate) + 1;
  if (totalDays < 1) {
    throw new MotorClaimError("Policy end date is before its start date");
  }
  const used = daysBetween(terms.startDate, settledOn) + 1;
  const usedDays = Math.min(Math.max(used, 0), totalDays);
  const unusedDays = totalDays - usedDays;
  return {
    totalDays, usedDays, unusedDays,
    amount: mulDiv(terms.premium, BigInt(unusedDays),
      BigInt(totalDays), "HALF_UP"),
    roundingNote: ROUNDING_NOTE,
  };
}

export function totalLossChecklist(
  financed: boolean,
  docs: ClaimDocs,
): ChecklistItem[] {
  const list = [
    ...(financed ? [{
      key: "finance-clearance" as const,
      label: "Finance company clearance letter",
    }] : []),
    { key: "cancellation-or-transfer" as const,
      label: "Vehicle cancellation or transfer certificate" },
    { key: "spare-keys" as const, label: "Spare keys handed over" },
  ];
  return buildChecklist(list, docs);
}

export function totalLossBlockers(
  financed: boolean,
  docs: ClaimDocs,
): ChecklistItem[] {
  return totalLossChecklist(financed, docs).filter((i) => !i.present);
}
