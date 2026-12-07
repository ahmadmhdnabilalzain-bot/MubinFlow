import type { Fils } from "@payroll/engine";
import type { Emirate } from "./types";

/* ---------------- Motor: the risk ---------------- */

export const VEHICLE_CLASSES = [
  "sedan", "suv", "luxury", "pickup", "van",
] as const;
export type VehicleClass = (typeof VEHICLE_CLASSES)[number];

export const MOTOR_USES = ["private", "business", "hire"] as const;
export type MotorUse = (typeof MOTOR_USES)[number];

export type CoverType = "comprehensive" | "third_party";

export interface MotorRisk {
  line: "motor";
  vehicleClass: VehicleClass;
  /** Market value of the vehicle, whole fils. */
  valueFils: Fils;
  /** Year of manufacture. */
  year: number;
  use: MotorUse;
  driverAge: number;
  /** Whole years without a claim; 0 when unknown. */
  yearsNoClaim: number;
  cover: CoverType;
  emirate: Emirate;
}

/* ---------------- Motor: one insurer's rating table ---------------- */

export const ADD_ON_CODES = [
  "agency_repair", "roadside_help", "replacement_car",
  "personal_accident", "gcc_cover", "off_road",
] as const;
export type AddOnCode = (typeof ADD_ON_CODES)[number];

/** Included in the premium, optional at a price, or not offered. */
export type AddOnTerm =
  | { kind: "included" }
  | { kind: "optional"; price: Fils }
  | { kind: "not_offered" };

/** A value band: minFils <= value < maxFils (null = no upper limit). */
export interface ValueBand {
  minFils: Fils;
  maxFils: Fils | null;
  /** Comprehensive base rate, basis points of the vehicle value. */
  rateBp: number;
}

/** Inclusive driver age band with its factor (10000 = 1.00). */
export interface AgeFactor {
  minAge: number;
  maxAge: number;
  factorBp: number;
}

/** From `minYears` clear years up; the highest match applies. */
export interface NoClaimFactor {
  minYears: number;
  factorBp: number;
}

/** From `minAge` years old up; the highest match applies. */
export interface VehicleAgeFactor {
  minAge: number;
  factorBp: number;
}

export interface MotorInsurerTable {
  insurerId: string;
  insurerName: string;
  /** Comprehensive base rate bands for each vehicle class. */
  bands: Partial<Record<VehicleClass, readonly ValueBand[]>>;
  driverAgeFactors: readonly AgeFactor[];
  noClaimFactors: readonly NoClaimFactor[];
  vehicleAgeFactors: readonly VehicleAgeFactor[];
  /** Oldest vehicle (in years) this insurer will rate. */
  maxVehicleAge: number;
  useFactorsBp: Record<MotorUse, number>;
  /** Missing emirate = 10000. */
  emirateFactorsBp: Partial<Record<Emirate, number>>;
  /** Flat third-party price per class; a missing class is not offered. */
  thirdPartyPrices: Partial<Record<VehicleClass, Fils>>;
  minimumPremium: Fils;
  excess: Record<CoverType, Fils>;
  /** Extra excess when the driver is under `underAge`. */
  youngDriver: { underAge: number; extraExcess: Fils };
  addOns: Record<AddOnCode, AddOnTerm>;
}

/* ---------------- Medical ---------------- */

export const AGE_BANDS = [
  "0-17", "18-25", "26-35", "36-45", "46-55", "56-64", "65+",
] as const;
export type AgeBand = (typeof AGE_BANDS)[number];

export type Relation =
  | "self" | "spouse" | "child" | "parent" | "employee" | "dependant";

export interface MedicalMember {
  ageBand: AgeBand;
  relation: Relation;
}

export interface MedicalRisk {
  line: "medical";
  emirate: Emirate;
  members: readonly MedicalMember[];
  /** "individual" covers one person or a family; "group" a company. */
  kind: "individual" | "group";
}

export type NetworkTier = "basic" | "standard" | "enhanced" | "premium";

export interface MedicalPlan {
  insurerId: string;
  insurerName: string;
  planId: string;
  planName: string;
  segment: "individual" | "group";
  /** Fewest members the plan accepts (a group plan, usually). */
  minMembers: number;
  emirates: readonly Emirate[];
  annualLimit: Fils;
  networkTier: NetworkTier;
  /** Outpatient co-pay, basis points of each claim. */
  outpatientCopayBp: number;
  deductible: Fils;
  /** Zero limit = not covered. */
  maternityLimit: Fils;
  dentalLimit: Fils;
  opticalLimit: Fils;
  waitingMonths: {
    preExisting: number;
    maternity: number;
  };
  /** Yearly premium per member; a missing band is not offered. */
  premiumByBand: Partial<Record<AgeBand, Fils>>;
  /** Missing emirate = 10000. */
  emirateFactorsBp: Partial<Record<Emirate, number>>;
  /** Group only: from `minMembers` up, the highest match applies. */
  groupDiscounts: readonly { minMembers: number; discountBp: number }[];
}
