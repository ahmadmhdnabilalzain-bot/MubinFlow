import type { Fils } from "@payroll/engine";
import { MEDICAL_INSURER_IDS } from "./reference";
import type { AgeBand, Emirate, MedicalPlan } from "./types";
import { aed } from "./util";

/**
 * The health plans of the public quote journey (individuals and
 * families). SAMPLE numbers, fictional insurers: a plain deterministic
 * table, kept apart from the rating facts the quotation desk reads, so
 * no plan, policy or figure already in the book moves.
 *
 * Calibration (reasoned from public price ranges of the UAE market, no
 * brand named): a basic plan costs a few hundred to about two thousand
 * dirhams a year per adult with a 150,000 limit, a restricted network
 * and a visible co-pay; mid plans a few thousand; plans with maternity,
 * dental and optical cost more; a wide-network plan with a large limit
 * and worldwide cover costs several times a basic plan. Cost rises with
 * age, steeply after 50 and 60.
 */

export type PlanTier = "basic" | "essential" | "enhanced" | "premier";
export const PLAN_TIERS: readonly PlanTier[] =
  ["basic", "essential", "enhanced", "premier"];

export type AreaOfCover = "uae" | "worldwide_ex_us" | "worldwide";

/** The age bands the data's rating uses (types.ts AgeBand). */
export const ONLINE_BANDS: readonly AgeBand[] =
  ["0-17", "18-30", "31-40", "41-50", "51-60", "61+"];

/** A plan of the journey: the data's medical plan, plus what a buyer
 * compares. It is a MedicalPlan, so the client app reads it too. */
export interface OnlinePlan extends MedicalPlan {
  tier: PlanTier;
  area: AreaOfCover;
  /** Co-pay on a consultation and on medicines, basis points. */
  consultCopayBp: number;
  medicineCopayBp: number;
  /** Most the client pays on one medicine bill, fils (0 = no cap). */
  medicineCap: Fils;
  /** Wellness check allowance, fils (0 = none). */
  wellnessFils: Fils;
  /** Extra charge on a woman of child-bearing age, basis points of
   * her own premium, when the plan covers maternity. */
  maternityLoadingBp: number;
  /** The plan is for monthly salaries in the lower band. */
  forLowerSalary: boolean;
  /** Emirate factor on the premium, basis points (10000 = x1). */
  emirateFactorBp: Readonly<Record<"dubai" | "abu-dhabi" | "northern",
    number>>;
}

interface Shape {
  tier: PlanTier;
  name: string;
  limit: number;
  network: MedicalPlan["networkTier"];
  area: AreaOfCover;
  consult: number;
  medicine: number;
  cap: number;
  deductible: number;
  maternity: number | null;
  dental: number;
  optical: number;
  wellness: number;
  waits: [number, number, number];
  loading: number;
  /** Premium by band, whole dirhams, before the insurer's scale. */
  bands: readonly [number, number, number, number, number, number];
  factors: [number, number, number];
}

const SHAPES: readonly Shape[] = [
  { tier: "basic", name: "Basic Care", limit: 150000,
    network: "essential", area: "uae", consult: 2000, medicine: 3000,
    cap: 1500, deductible: 250, maternity: null, dental: 0, optical: 0,
    wellness: 0, waits: [6, 0, 6], loading: 0,
    bands: [640, 780, 940, 1240, 1900, 5200],
    factors: [10000, 10600, 9200] },
  { tier: "essential", name: "Essential Care", limit: 150000,
    network: "standard", area: "uae", consult: 2000, medicine: 2000,
    cap: 0, deductible: 500, maternity: null, dental: 0, optical: 0,
    wellness: 0, waits: [6, 0, 6], loading: 0,
    bands: [1700, 2300, 2900, 3900, 5600, 9500],
    factors: [10000, 10600, 9200] },
  { tier: "enhanced", name: "Enhanced Care", limit: 250000,
    network: "standard", area: "worldwide_ex_us", consult: 1000,
    medicine: 1000, cap: 0, deductible: 250, maternity: 15000,
    dental: 1500, optical: 500, wellness: 300, waits: [6, 10, 3],
    loading: 2200, bands: [2890, 3910, 4930, 6630, 9520, 16150],
    factors: [10000, 10600, 9200] },
  { tier: "premier", name: "Premier Care", limit: 1000000,
    network: "premier", area: "worldwide", consult: 0, medicine: 0,
    cap: 0, deductible: 0, maternity: 50000, dental: 4000, optical: 1500,
    wellness: 800, waits: [3, 6, 0], loading: 2200,
    bands: [5440, 7360, 9280, 12480, 17920, 30400],
    factors: [10000, 10600, 9200] },
];

/** Insurer scale on the table, basis points (10000 = x1). */
const SCALE: Record<string, number> = {
  "ins-najma": 10000, "ins-wahat": 10500, "ins-sadaf": 9700,
  "ins-ofuq": 9400, "ins-hayat": 10200,
};

/**
 * What each insurer does differently from the table, apart from price:
 * its own co-pay, deductible, dental and optical allowance, wellness
 * check and pre-existing waiting period. Deltas on the tier's shape
 * (never below zero; an allowance a tier does not have stays none), so
 * two insurers' plans of one level differ in at least one benefit.
 */
interface Perk {
  consultBp: number;
  deductible: number;
  dental: number;
  optical: number;
  wellness: number;
  preMonths: number;
}

const NO_PERK: Perk = { consultBp: 0, deductible: 0, dental: 0,
  optical: 0, wellness: 0, preMonths: 0 };

const PERKS: Record<string, Perk> = {
  "ins-najma": NO_PERK,
  "ins-wahat": { ...NO_PERK, dental: 1000, optical: 300, wellness: 200,
    preMonths: -2 },
  "ins-sadaf": { ...NO_PERK, deductible: 250, preMonths: -3 },
  "ins-ofuq": { ...NO_PERK, consultBp: 1000, preMonths: 3 },
  "ins-hayat": { ...NO_PERK, deductible: -250, wellness: 100,
    optical: 200 },
};

const lift = (base: number, delta: number): number =>
  base === 0 && delta > 0 ? base : Math.max(0, base + delta);

const EMIRATES: readonly Emirate[] = ["Dubai", "Abu Dhabi", "Sharjah"];

const scaled = (whole: number, bp: number): Fils =>
  // Whole dirhams x scale, half up to the dirham, then to fils.
  aed(Math.floor((whole * bp + 5000) / 10000));

function planFor(insurerId: string, tier: Shape): OnlinePlan {
  const bp = SCALE[insurerId] ?? 10000;
  const k = PERKS[insurerId] ?? NO_PERK;
  const sh: Shape = { ...tier,
    consult: Math.max(0, tier.consult + (tier.consult === 0 ? 0
      : k.consultBp)),
    deductible: Math.max(0, tier.deductible + k.deductible),
    dental: lift(tier.dental, k.dental),
    optical: lift(tier.optical, k.optical),
    wellness: lift(tier.wellness, k.wellness),
    waits: [Math.max(0, tier.waits[0] + k.preMonths), tier.waits[1],
      tier.waits[2]] };
  const premiumByBandFils = {} as Record<AgeBand, Fils>;
  ONLINE_BANDS.forEach((band, i) => {
    premiumByBandFils[band] = scaled(sh.bands[i]!, bp);
  });
  return {
    id: `onl-${insurerId.slice(4)}-${sh.tier}`, insurerId, name: sh.name,
    annualLimitFils: aed(sh.limit), networkTier: sh.network,
    coPayPct: sh.consult / 100, deductibleFils: aed(sh.deductible),
    maternityLimitFils: sh.maternity === null ? null : aed(sh.maternity),
    dentalLimitFils: aed(sh.dental), opticalLimitFils: aed(sh.optical),
    waitingPeriods: { preExistingMonths: sh.waits[0],
      maternityMonths: sh.waits[1], chronicMonths: sh.waits[2] },
    emirates: EMIRATES, premiumByBandFils, tier: sh.tier, area: sh.area,
    consultCopayBp: sh.consult, medicineCopayBp: sh.medicine,
    medicineCap: aed(sh.cap), wellnessFils: aed(sh.wellness),
    maternityLoadingBp: sh.maternity === null ? 0 : sh.loading,
    forLowerSalary: sh.tier === "basic",
    emirateFactorBp: { dubai: sh.factors[0], "abu-dhabi": sh.factors[1],
      northern: sh.factors[2] },
  };
}

/** Every plan of the journey: each tier at each medical insurer. */
export const ONLINE_PLANS: readonly OnlinePlan[] = MEDICAL_INSURER_IDS
  .flatMap((id) => SHAPES.map((sh) => planFor(id, sh)));

/** The ids of the journey's plans (the client app finds them here). */
export const isOnlinePlanId = (id: string | undefined): boolean =>
  id !== undefined && id.startsWith("onl-");

/** The lower salary band tops out here, AED a month. */
export const LOWER_SALARY_CEILING_AED = 4000;
