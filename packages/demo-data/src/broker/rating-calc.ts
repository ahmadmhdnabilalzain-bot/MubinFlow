import { fils, mulDiv, type Fils } from "@payroll/engine";
import type {
  AgeBand, FactorBand, MedicalPlan, MotorRating, VehicleClass,
} from "./types";

/**
 * The plain rating the data set itself uses (the quotation builder
 * may reuse it): premium = value x band rate x driver-age factor x
 * years-without-claim factor, never below the insurer's minimum, then
 * rounded to whole dirhams. All in fils with the engine's `mulDiv`.
 */

/** Round fils to whole dirhams, half up. */
export const roundAed = (x: Fils): Fils =>
  fils(mulDiv(x, 1n, 100n, "HALF_UP") * 100n);

export function factorFor(table: readonly FactorBand[], n: number)
  : bigint {
  const hit = table.find((b) => n >= b.min && n <= b.max);
  return hit ? hit.factorBps : table[table.length - 1]!.factorBps;
}

export function motorComprehensive(
  r: MotorRating, cls: VehicleClass, value: Fils, driverAge: number,
  noClaimsYears: number,
): Fils {
  const band = r.bands[cls].find(
    (b) => b.upToFils === null || value <= b.upToFils)!;
  let p = mulDiv(value, band.rateBps, 10000n, "HALF_UP");
  p = mulDiv(p, factorFor(r.driverAge, driverAge), 10000n, "HALF_UP");
  p = mulDiv(p, factorFor(r.noClaimsYears, noClaimsYears), 10000n,
    "HALF_UP");
  return roundAed(p < r.minimumPremiumFils ? r.minimumPremiumFils : p);
}

export const motorThirdParty = (r: MotorRating, cls: VehicleClass): Fils =>
  roundAed(r.thirdPartyFils[cls]);

export function ageBandOf(age: number): AgeBand {
  if (age <= 17) return "0-17";
  if (age <= 30) return "18-30";
  if (age <= 40) return "31-40";
  if (age <= 50) return "41-50";
  if (age <= 60) return "51-60";
  return "61+";
}

export const medicalPremium = (plan: MedicalPlan, age: number): Fils =>
  roundAed(plan.premiumByBandFils[ageBandOf(age)]);
