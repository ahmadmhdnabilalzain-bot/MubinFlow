import { fils, type Fils } from "@payroll/engine";
import type {
  AddOnCode, AddOnTerm, AgeBand, MedicalPlan, MotorInsurerTable,
  NetworkTier, ValueBand, VehicleClass,
} from "../quotebuilder";
import type { Emirate as QbEmirate } from "../quotebuilder";
import type {
  BrokerRatingFacts, FactsMedicalPlan, FactsMotorRating, Insurer,
  MedicalExtras, MotorExtras,
} from "./source";

/**
 * Rating facts (the data set, F0b) to the quotation builder's input
 * types (W12a). Pure: nothing is read from a clock or a store. The two
 * vocabularies differ in a few places; each choice is stated here and
 * in the W12b report:
 *
 * - Vehicle class: the data set's "saloon" is the builder's "sedan"; a
 *   "sports" car is rated as "luxury" (the builder has no sports class).
 * - Value bands: the data set's band is value <= upper bound, the
 *   builder's is value < upper bound. The two differ only for a value
 *   exactly on a bound (the builder puts it in the next band).
 * - Medical age bands: the builder's seven bands take the price of the
 *   data set's band that holds the middle age of the builder's band.
 */

const aed = (dirhams: number): Fils => fils(BigInt(dirhams) * 100n);

export const classOf = (c: string): VehicleClass =>
  c === "saloon" ? "sedan" : c === "sports" ? "luxury"
    : c as VehicleClass;

/** The builder's emirate keys for the data set's names. */
const EMIRATE_KEY: Record<string, QbEmirate> = {
  Dubai: "dubai", "Abu Dhabi": "abu_dhabi", Sharjah: "sharjah",
};
export const emirateKey = (name: string): QbEmirate =>
  EMIRATE_KEY[name] ?? "dubai";
export const emirateName = (k: QbEmirate): string =>
  Object.entries(EMIRATE_KEY).find(([, v]) => v === k)?.[0] ?? k;

/** The broker's emirates (the data set sells in three). */
export const BROKER_EMIRATES: readonly QbEmirate[] =
  ["dubai", "abu_dhabi", "sharjah"];

const TIER: Record<string, NetworkTier> = {
  essential: "basic", standard: "standard", premier: "premium",
};

/** Builder age band to the data set's band that prices it. */
const BAND_OF: Record<AgeBand, string> = {
  "0-17": "0-17", "18-25": "18-30", "26-35": "18-30", "36-45": "31-40",
  "46-55": "41-50", "56-64": "51-60", "65+": "61+",
};

const ADD_ONS: readonly AddOnCode[] = ["agency_repair", "roadside_help",
  "replacement_car", "personal_accident", "gcc_cover", "off_road"];

function bandsOf(r: FactsMotorRating, facts: string): ValueBand[] {
  const src = r.bands[facts as keyof typeof r.bands];
  let min = fils(0n);
  return src.map((b) => {
    const band: ValueBand = { minFils: min, maxFils: b.upToFils,
      rateBp: Number(b.rateBps) };
    if (b.upToFils !== null) min = b.upToFils;
    return band;
  });
}

export function motorTable(r: FactsMotorRating, insurers:
  readonly Insurer[], x: MotorExtras): MotorInsurerTable {
  const name = insurers.find((i) => i.id === r.insurerId)?.name ??
    r.insurerId;
  const addOns = {} as Record<AddOnCode, AddOnTerm>;
  for (const code of ADD_ONS) {
    const o = r.addOns.find((a) => a.kind === code);
    addOns[code] = o === undefined || o.mode === "not_offered"
      ? { kind: "not_offered" } : o.mode === "included"
        ? { kind: "included" } : { kind: "optional", price: o.priceFils };
  }
  const tp = r.thirdPartyFils;
  return { insurerId: r.insurerId, insurerName: name,
    bands: { sedan: bandsOf(r, "saloon"), suv: bandsOf(r, "suv"),
      pickup: bandsOf(r, "pickup"), van: bandsOf(r, "van"),
      luxury: bandsOf(r, "luxury") },
    driverAgeFactors: r.driverAge.map((f) => ({ minAge: f.min,
      maxAge: f.max, factorBp: Number(f.factorBps) })),
    noClaimFactors: r.noClaimsYears.map((f) => ({ minYears: f.min,
      factorBp: Number(f.factorBps) })),
    vehicleAgeFactors: x.vehicleAgeBp.map((v) => ({ minAge: v.fromYears,
      factorBp: v.factorBp })),
    maxVehicleAge: x.maxVehicleAge,
    useFactorsBp: { ...x.useBp }, emirateFactorsBp: { ...x.emirateBp },
    thirdPartyPrices: { sedan: tp.saloon, suv: tp.suv, pickup: tp.pickup,
      van: tp.van, luxury: tp.luxury },
    minimumPremium: r.minimumPremiumFils,
    excess: { comprehensive: r.excessFils, third_party: fils(0n) },
    youngDriver: { underAge: 25,
      extraExcess: aed(x.youngDriverExtraExcessAed) },
    addOns };
}

/** One data-set plan becomes an individual plan and a group plan. */
export function medicalPlans(p: FactsMedicalPlan, insurers:
  readonly Insurer[], x: MedicalExtras): MedicalPlan[] {
  const name = insurers.find((i) => i.id === p.insurerId)?.name ??
    p.insurerId;
  const premiumByBand: Partial<Record<AgeBand, Fils>> = {};
  for (const band of Object.keys(BAND_OF) as AgeBand[]) {
    premiumByBand[band] = p.premiumByBandFils[
      BAND_OF[band] as keyof typeof p.premiumByBandFils];
  }
  const base = {
    insurerId: p.insurerId, insurerName: name, planName: p.name,
    emirates: p.emirates.map(emirateKey), annualLimit: p.annualLimitFils,
    networkTier: TIER[p.networkTier] ?? "standard",
    outpatientCopayBp: p.coPayPct * 100, deductible: p.deductibleFils,
    maternityLimit: p.maternityLimitFils ?? fils(0n),
    dentalLimit: p.dentalLimitFils, opticalLimit: p.opticalLimitFils,
    waitingMonths: { preExisting: p.waitingPeriods.preExistingMonths,
      maternity: p.waitingPeriods.maternityMonths },
    premiumByBand, emirateFactorsBp: { ...x.emirateBp } };
  return [
    { ...base, planId: p.id, segment: "individual", minMembers: 1,
      groupDiscounts: [] },
    { ...base, planId: `${p.id}-group`, segment: "group",
      minMembers: x.groupMinMembers,
      groupDiscounts: x.groupDiscounts.map((d) => ({ ...d })) },
  ];
}

export function motorTables(facts: BrokerRatingFacts, insurers:
  readonly Insurer[], extras: Readonly<Record<string, MotorExtras>>):
  MotorInsurerTable[] {
  return facts.motor.flatMap((r) => {
    const x = extras[r.insurerId];
    return x === undefined ? [] : [motorTable(r, insurers, x)];
  });
}

export function allMedicalPlans(facts: BrokerRatingFacts, insurers:
  readonly Insurer[], x: MedicalExtras): MedicalPlan[] {
  return facts.medical.flatMap((p) => medicalPlans(p, insurers, x));
}
