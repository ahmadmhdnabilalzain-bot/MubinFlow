import { fils, mulDiv, type Fils } from "@payroll/engine";
import {
  MEDICAL_INSURER_IDS, MOTOR_INSURER_IDS,
} from "./reference";
import type {
  AddOnKind, AddOnOffer, AgeBand, BrokerRatingFacts, Emirate,
  FactorBand, MedicalPlan, MotorRating, NetworkTier, ValueBand,
  VehicleClass,
} from "./types";
import { aed } from "./util";

/**
 * Rating facts for the quotation builder. SAMPLE numbers: a plain,
 * deterministic table per insurer, not any real insurer's rates. Each
 * insurer scales one shared base table, so the panel differs in a way
 * a producer can explain.
 */

export const VEHICLE_CLASSES: readonly VehicleClass[] =
  ["saloon", "suv", "pickup", "van", "luxury", "sports"];
export const AGE_BANDS: readonly AgeBand[] =
  ["0-17", "18-30", "31-40", "41-50", "51-60", "61+"];

/** Upper bound in dirhams (null = open) and comprehensive bps. */
const BASE_BANDS: Record<VehicleClass, readonly [number | null, number][]> = {
  saloon: [[60000, 340], [120000, 300], [null, 270]],
  suv: [[90000, 360], [180000, 320], [null, 290]],
  pickup: [[80000, 350], [150000, 315], [null, 285]],
  van: [[70000, 370], [130000, 335], [null, 305]],
  luxury: [[250000, 300], [500000, 270], [null, 245]],
  sports: [[200000, 430], [450000, 390], [null, 350]],
};

const BASE_THIRD_PARTY_AED: Record<VehicleClass, number> = {
  saloon: 780, suv: 980, pickup: 900, van: 950, luxury: 1350,
  sports: 1600,
};

/** Insurer scale on the base table, in basis points (10000 = x1). */
const MOTOR_SCALE: Record<string, bigint> = {
  "ins-najma": 10000n, "ins-wahat": 9600n, "ins-sadaf": 10400n,
  "ins-ofuq": 9300n, "ins-mizan": 9800n,
};
const MEDICAL_SCALE: Record<string, bigint> = {
  "ins-najma": 10000n, "ins-wahat": 10500n, "ins-sadaf": 9700n,
  "ins-ofuq": 9400n, "ins-hayat": 10200n,
};

const scale = (x: bigint, s: bigint): bigint => (x * s) / 10000n;

export const DRIVER_AGE: readonly FactorBand[] = [
  { min: 18, max: 24, factorBps: 14000n },
  { min: 25, max: 29, factorBps: 11500n },
  { min: 30, max: 59, factorBps: 10000n },
  { min: 60, max: 99, factorBps: 11000n },
];

export const NO_CLAIMS_YEARS: readonly FactorBand[] = [
  { min: 0, max: 0, factorBps: 10000n },
  { min: 1, max: 1, factorBps: 9500n },
  { min: 2, max: 2, factorBps: 9000n },
  { min: 3, max: 4, factorBps: 8500n },
  { min: 5, max: 99, factorBps: 7500n },
];

export const ADD_ON_KINDS: readonly AddOnKind[] = [
  "agency_repair", "roadside_help", "replacement_car",
  "personal_accident", "gcc_cover", "off_road",
];

const BASE_ADD_ON_AED: Record<AddOnKind, number> = {
  agency_repair: 650, roadside_help: 120, replacement_car: 380,
  personal_accident: 160, gcc_cover: 210, off_road: 300,
};

/** Per insurer: the mode of each add-on, in ADD_ON_KINDS order
 * (I included, O optional, N not offered). */
const ADD_ON_MODES: Record<string, string> = {
  "ins-najma": "OOOIOO", "ins-wahat": "OIOOON", "ins-sadaf": "OOONOO",
  "ins-ofuq": "IOOOOO", "ins-mizan": "OOIONO",
};

/**
 * Each insurer's own minimum premium (dirhams) for comprehensive
 * cover. Fictional demo rating: a low-value or older car is priced
 * at the insurer's floor, so the floors differ per insurer and the
 * panel never collapses to one figure.
 */
const MINIMUM_PREMIUM_AED: Record<string, number> = {
  "ins-najma": 1500, "ins-wahat": 1420, "ins-sadaf": 1640,
  "ins-ofuq": 1360, "ins-mizan": 1560,
};

const EXCESS_AED: Record<string, number> = {
  "ins-najma": 500, "ins-wahat": 750, "ins-sadaf": 500,
  "ins-ofuq": 1000, "ins-mizan": 500,
};

function addOnsFor(insurerId: string, s: bigint): AddOnOffer[] {
  const modes = ADD_ON_MODES[insurerId]!;
  return ADD_ON_KINDS.map((kind, i) => {
    const m = modes[i];
    const mode = m === "I" ? "included"
      : m === "O" ? "optional" : "not_offered";
    const price = mode === "optional"
      ? fils(scale(BigInt(BASE_ADD_ON_AED[kind]) * 100n, s)) : fils(0n);
    return { kind, mode, priceFils: price };
  });
}

function motorFor(insurerId: string): MotorRating {
  const s = MOTOR_SCALE[insurerId]!;
  const bands = {} as Record<VehicleClass, readonly ValueBand[]>;
  const tp = {} as Record<VehicleClass, Fils>;
  for (const cls of VEHICLE_CLASSES) {
    bands[cls] = BASE_BANDS[cls].map(([upTo, bps]) => ({
      upToFils: upTo === null ? null : aed(upTo),
      rateBps: scale(BigInt(bps), s) }));
    tp[cls] = fils(scale(BigInt(BASE_THIRD_PARTY_AED[cls]) * 100n, s));
  }
  return { insurerId, bands, thirdPartyFils: tp,
    minimumPremiumFils: aed(MINIMUM_PREMIUM_AED[insurerId]!),
    driverAge: DRIVER_AGE, noClaimsYears: NO_CLAIMS_YEARS,
    excessFils: aed(EXCESS_AED[insurerId]!),
    addOns: addOnsFor(insurerId, s) };
}

interface PlanShape {
  key: "basic" | "enhanced" | "premier";
  name: string;
  limitAed: number;
  tier: NetworkTier;
  coPayPct: number;
  deductibleAed: number;
  maternityAed: number | null;
  dentalAed: number;
  opticalAed: number;
  /** Multiplier on the base premium by band, in bps. */
  multBps: bigint;
  waits: [number, number, number];
  emirates: readonly Emirate[];
}

const SHAPES: readonly PlanShape[] = [
  { key: "basic", name: "Essential Care", limitAed: 150000,
    tier: "essential", coPayPct: 20, deductibleAed: 500,
    maternityAed: null, dentalAed: 0, opticalAed: 0, multBps: 10000n,
    waits: [6, 0, 6], emirates: ["Dubai", "Sharjah"] },
  { key: "enhanced", name: "Enhanced Care", limitAed: 250000,
    tier: "standard", coPayPct: 10, deductibleAed: 250,
    maternityAed: 15000, dentalAed: 1500, opticalAed: 500,
    multBps: 17000n, waits: [6, 10, 3],
    emirates: ["Dubai", "Abu Dhabi", "Sharjah"] },
  { key: "premier", name: "Premier Care", limitAed: 1000000,
    tier: "premier", coPayPct: 0, deductibleAed: 0,
    maternityAed: 50000, dentalAed: 4000, opticalAed: 1500,
    multBps: 32000n, waits: [3, 6, 0],
    emirates: ["Dubai", "Abu Dhabi", "Sharjah"] },
];

/** Base annual premium by age band, dirhams, for the Essential plan. */
const BASE_BAND_AED: Record<AgeBand, number> = {
  "0-17": 1700, "18-30": 2300, "31-40": 2900, "41-50": 3900,
  "51-60": 5600, "61+": 9500,
};

const shortId = (insurerId: string): string => insurerId.slice(4);

function plansFor(insurerId: string): MedicalPlan[] {
  const s = MEDICAL_SCALE[insurerId]!;
  return SHAPES.map((sh) => {
    const premium = {} as Record<AgeBand, Fils>;
    for (const band of AGE_BANDS) {
      const base = fils(BigInt(BASE_BAND_AED[band]) * 100n);
      premium[band] = mulDiv(base, sh.multBps * s, 100000000n, "HALF_UP");
    }
    return { id: `plan-${shortId(insurerId)}-${sh.key}`, insurerId,
      name: sh.name, annualLimitFils: aed(sh.limitAed),
      networkTier: sh.tier, coPayPct: sh.coPayPct,
      deductibleFils: aed(sh.deductibleAed),
      maternityLimitFils: sh.maternityAed === null
        ? null : aed(sh.maternityAed),
      dentalLimitFils: aed(sh.dentalAed),
      opticalLimitFils: aed(sh.opticalAed),
      waitingPeriods: { preExistingMonths: sh.waits[0],
        maternityMonths: sh.waits[1], chronicMonths: sh.waits[2] },
      emirates: sh.emirates, premiumByBandFils: premium };
  });
}

export function buildRatingFacts(): BrokerRatingFacts {
  return {
    motor: MOTOR_INSURER_IDS.map(motorFor),
    medical: MEDICAL_INSURER_IDS.flatMap(plansFor),
  };
}
