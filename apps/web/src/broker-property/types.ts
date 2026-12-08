import type { Fils } from "@payroll/engine";

/**
 * Commercial property for companies (broker edition): the shapes the
 * rating, the quotation, the policy, the endorsements and the claims
 * share. Money is whole fils (bigint); a rate is a whole number of
 * ten-thousandths of a per mille (8500 = 0.85 per mille).
 */
export type PropertyLine = "office" | "factory";

export const ACTIVITIES = ["office", "retail", "warehouse",
  "light-factory", "heavy-factory"] as const;
export type Activity = (typeof ACTIVITIES)[number];

export const BUILDINGS = ["office-floor", "shop-unit", "warehouse",
  "factory-shed", "mixed-use"] as const;
export type BuildingType = (typeof BUILDINGS)[number];

export const CONSTRUCTIONS = ["concrete", "mixed", "steel-panel"] as const;
export type Construction = (typeof CONSTRUCTIONS)[number];

export const EMIRATES = ["Dubai", "Abu Dhabi", "Sharjah"] as const;
export type PropertyEmirate = (typeof EMIRATES)[number];

/** A civil defence certificate (a generic term: no authority named). */
export type CivilDefence = "valid" | "expired" | "none";

export interface Protection {
  sprinklers: boolean;
  alarms: boolean;
  civilDefence: CivilDefence;
}

/** The sums insured at one location, whole fils. */
export interface Sums {
  building: Fils;
  contents: Fils;
  fitOut: Fils;
  stock: Fils;
  machinery: Fils;
}
export const SUM_KEYS = ["building", "contents", "fitOut", "stock",
  "machinery"] as const;
export type SumKey = (typeof SUM_KEYS)[number];

export interface Location {
  id: string;
  label: string;
  emirate: PropertyEmirate;
  area: string;
  building: BuildingType;
  construction: Construction;
  protection: Protection;
  sums: Sums;
}

export type CoverCode = "par" | "fire" | "mb" | "bi" | "money" |
  "fidelity" | "liability" | "transit";

export const COVER_CODES: readonly CoverCode[] = ["par", "fire", "mb",
  "bi", "money", "fidelity", "liability", "transit"];

/** The limits asked for the covers that are not a sum at a location. */
export interface Limits {
  grossProfit: Fils;
  indemnityMonths: number;
  money: Fils;
  fidelity: Fils;
  liability: Fils;
  transit: Fils;
}

/** What the company asked for: the risk the panel is rated on. */
export interface PropertyRisk {
  line: PropertyLine;
  activity: Activity;
  /** What a factory makes, or what a shop or warehouse sells. */
  detail: string;
  locations: readonly Location[];
  covers: readonly CoverCode[];
  limits: Limits;
  /** Claims in the last three years, and their total (whole fils). */
  claims3y: number;
  claimsFils: Fils;
}

/** One cover line of one insurer's option. */
export interface CoverLine {
  code: CoverCode;
  basisFils: Fils;
  /** Ten-thousandths of a per mille of the basis. */
  rate: number;
  premiumFils: Fils;
}

export interface TermLine { label: string; text: string }

/** One insurer's answer for the whole risk. */
export type PropertyOption =
  | { eligible: false; insurerId: string; insurerName: string;
    reasons: readonly string[] }
  | { eligible: true; insurerId: string; insurerName: string;
    lines: readonly CoverLine[]; netFils: Fils;
    deductibles: readonly TermLine[]; subLimits: readonly TermLine[];
    exclusions: readonly string[]; why: readonly string[] };

/** Why a survey is asked for, and the recommendations that follow. */
export interface Survey {
  required: boolean;
  reasons: readonly string[];
  note: string;
  recommendations: readonly string[];
}
