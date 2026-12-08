import { fils, mulDiv, type Fils } from "@payroll/engine";
import { addDays } from "./dates";
import type { CommissionLine, Emirate, HomeDetails } from "./types";
import { BROKER_VAT_BPS } from "./types";
import { aed } from "./util";

/**
 * The home insurance of the public quote journey and of the seeded
 * home policies. SAMPLE numbers, fictional insurers: a plain
 * deterministic table, kept apart from the rating facts the quotation
 * desk reads, so no policy, invoice or statement already in the book
 * moves.
 *
 * Calibration (reasoned from public UAE price guides, no brand named):
 * contents-only cover for a rented apartment is priced at about 0.30%
 * to 0.50% of the contents value a year (an entry price of a few
 * hundred dirhams, about AED 1,000 for AED 200,000 of contents);
 * building cover for a villa at about 0.05% to 0.10% of the rebuild
 * value; personal belongings away from home at about 1% to 1.5%; a
 * domestic helper add-on at about AED 100 to 200 a helper; third-party
 * liability a flat AED 100 to 250. Typical excess: contents AED 250,
 * building AED 1,000. Apartment owners usually leave the building to
 * the owners' association, so building cover is offered to villa owners.
 */

export type HomeEmirate = "dubai" | "abu-dhabi" | "sharjah";
export type Dwelling = "apartment" | "villa";
export type Tenure = "owner" | "tenant";
export const HOME_EMIRATES: readonly HomeEmirate[] =
  ["dubai", "abu-dhabi", "sharjah"];

export type SecurityFeature = "alarm" | "guard" | "cctv" | "smoke";
export const SECURITY_FEATURES: readonly SecurityFeature[] =
  ["alarm", "guard", "cctv", "smoke"];

/** Liability limits offered, whole dirhams (0 = not taken). */
export const LIABILITY_LIMITS: readonly number[] =
  [0, 100_000, 250_000, 500_000];

export interface HomeInput {
  emirate: HomeEmirate;
  dwelling: Dwelling;
  tenure: Tenure;
  areaSqm: number;
  builtYear: number;
  security: readonly SecurityFeature[];
  /** Sums insured, whole fils as plain numbers (0 = not covered). */
  buildingFils: number;
  contentsFils: number;
  belongingsFils: number;
  helpers: number;
  liabilityAed: number;
  /** Optional covers. */
  accidental: boolean;
  moreAccommodation: boolean;
}

/** What each Demo insurer charges and gives. */
export interface HomeInsurer {
  id: string;
  /** Rates in basis points of the sum insured. */
  contentsBp: number;
  buildingBp: number;
  belongingsBp: number;
  /** Least premium of a cover, whole dirhams. */
  minContentsAed: number;
  minBuildingAed: number;
  minBelongingsAed: number;
  helperAed: number;
  /** Liability premium by limit, whole dirhams. */
  liabilityAed: Readonly<Record<number, number>>;
  excessContentsAed: number;
  excessBuildingAed: number;
  /** Most paid for one item of contents, whole dirhams. */
  itemLimitAed: number;
  /** Rent and hotel while the home cannot be lived in, whole dirhams. */
  accommodationAed: number;
  /** Accidental damage to contents: included, or a rate in bp. */
  accidental: "included" | number;
  /** The larger rent and hotel limit, extra rate bp of contents. */
  accommodationPlusBp: number;
  accommodationPlusAed: number;
  /** Commission this insurer pays the broker on home, basis points. */
  commissionBps: number;
  /** Plain-words differences shown on the quote card. */
  notes: readonly string[];
}

export const HOME_INSURERS: readonly HomeInsurer[] = [
  { id: "ins-najma", contentsBp: 44, buildingBp: 8, belongingsBp: 130,
    minContentsAed: 330, minBuildingAed: 900, minBelongingsAed: 140,
    helperAed: 150, liabilityAed: { 100000: 130, 250000: 190,
      500000: 280 },
    excessContentsAed: 250, excessBuildingAed: 1000, itemLimitAed: 7500,
    accommodationAed: 20000, accidental: 9, accommodationPlusBp: 4,
    accommodationPlusAed: 40000, commissionBps: 1500,
    notes: ["Water damage from pipes and appliances is covered",
      "Theft needs signs of forced entry"] },
  { id: "ins-wahat", contentsBp: 38, buildingBp: 7, belongingsBp: 110,
    minContentsAed: 300, minBuildingAed: 800, minBelongingsAed: 120,
    helperAed: 120, liabilityAed: { 100000: 110, 250000: 170,
      500000: 250 },
    excessContentsAed: 500, excessBuildingAed: 1500, itemLimitAed: 5000,
    accommodationAed: 15000, accidental: 12, accommodationPlusBp: 5,
    accommodationPlusAed: 30000, commissionBps: 1400,
    notes: ["Lower price, higher excess",
      "Accidental damage is an extra"] },
  { id: "ins-sadaf", contentsBp: 48, buildingBp: 9, belongingsBp: 150,
    minContentsAed: 360, minBuildingAed: 1000, minBelongingsAed: 160,
    helperAed: 180, liabilityAed: { 100000: 150, 250000: 220,
      500000: 320 },
    excessContentsAed: 250, excessBuildingAed: 750, itemLimitAed: 10000,
    accommodationAed: 30000, accidental: "included",
    accommodationPlusBp: 3, accommodationPlusAed: 60000,
    commissionBps: 1600,
    notes: ["Accidental damage to contents is included",
      "Highest single-item limit and the larger rent and hotel limit"] },
  { id: "ins-ofuq", contentsBp: 41, buildingBp: 6, belongingsBp: 120,
    minContentsAed: 320, minBuildingAed: 850, minBelongingsAed: 130,
    helperAed: 130, liabilityAed: { 100000: 120, 250000: 180,
      500000: 260 },
    excessContentsAed: 350, excessBuildingAed: 1000, itemLimitAed: 6000,
    accommodationAed: 18000, accidental: 10, accommodationPlusBp: 4,
    accommodationPlusAed: 36000, commissionBps: 1300,
    notes: ["Cheapest building cover",
      "Domestic helper accident cover has a lower benefit"] },
];

export const homeInsurerById = (id: string): HomeInsurer | undefined =>
  HOME_INSURERS.find((i) => i.id === id);

/** Emirate factor, basis points (10000 = x1). */
export const EMIRATE_FACTOR_BP: Readonly<Record<HomeEmirate, number>> = {
  dubai: 10000, "abu-dhabi": 9700, sharjah: 9200 };

/** Discount for each security feature, basis points off, capped. */
export const SECURITY_DISCOUNT_BP: Readonly<Record<SecurityFeature,
  number>> = { alarm: 400, guard: 300, cctv: 300, smoke: 200 };
export const SECURITY_DISCOUNT_CAP_BP = 800;

/** The year the demo counts building age from. */
export const HOME_YEAR = 2026;

/** Building age factor on the building cover, basis points. */
export function ageFactorBp(builtYear: number, year = HOME_YEAR): number {
  const age = year - builtYear;
  return age >= 16 ? 11500 : age >= 6 ? 10500 : 10000;
}

/** Villa contents carry a larger area to fill, basis points. */
export const VILLA_CONTENTS_BP = 10800;

export function securityDiscountBp(f: readonly SecurityFeature[]): number {
  const sum = [...new Set(f)].reduce((s, x) => s + SECURITY_DISCOUNT_BP[x],
    0);
  return Math.min(sum, SECURITY_DISCOUNT_CAP_BP);
}

/** Limits a buyer may choose within, whole dirhams. */
export const HOME_LIMITS = {
  buildingMinAed: 300_000, buildingMaxAed: 15_000_000,
  contentsMinAed: 20_000, contentsMaxAed: 2_000_000,
  belongingsMinAed: 5_000, belongingsMaxAed: 100_000,
  helpersMax: 4, areaMin: 20, areaMax: 2000,
  builtMin: 1970, builtMax: HOME_YEAR,
} as const;

/** What is wrong with the home or the sums, or null. Plain words. */
export function homeProblem(h: HomeInput): string | null {
  const L = HOME_LIMITS;
  const a = (f: number): number => f / 100;
  if (h.areaSqm < L.areaMin || h.areaSqm > L.areaMax) {
    return `The size should be between ${L.areaMin} and ${L.areaMax}` +
      " square metres.";
  }
  if (h.builtYear < L.builtMin || h.builtYear > L.builtMax) {
    return `The year built should be between ${L.builtMin} and ` +
      `${L.builtMax}.`;
  }
  if (h.tenure === "tenant" && h.buildingFils > 0) {
    return "A tenant does not insure the building: the landlord does.";
  }
  if (h.dwelling === "apartment" && h.buildingFils > 0) {
    return "Building cover is for villas: for an apartment the owners' " +
      "association insures the building.";
  }
  if (h.buildingFils > 0 && (a(h.buildingFils) < L.buildingMinAed ||
    a(h.buildingFils) > L.buildingMaxAed)) {
    return "The rebuild value should be between AED 300,000 and " +
      "AED 15,000,000.";
  }
  if (h.contentsFils > 0 && (a(h.contentsFils) < L.contentsMinAed ||
    a(h.contentsFils) > L.contentsMaxAed)) {
    return "Contents should be between AED 20,000 and AED 2,000,000.";
  }
  if (h.belongingsFils > 0 && (a(h.belongingsFils) < L.belongingsMinAed
    || a(h.belongingsFils) > L.belongingsMaxAed)) {
    return "Personal belongings should be between AED 5,000 and " +
      "AED 100,000.";
  }
  if (!Number.isInteger(h.helpers) || h.helpers < 0 ||
    h.helpers > L.helpersMax) return "Up to four domestic helpers.";
  if (!LIABILITY_LIMITS.includes(h.liabilityAed)) {
    return "Choose one of the liability limits.";
  }
  if (h.buildingFils + h.contentsFils + h.belongingsFils === 0 &&
    h.helpers === 0 && h.liabilityAed === 0) {
    return "Choose at least one thing to cover.";
  }
  if (h.accidental && h.contentsFils === 0) {
    return "Accidental damage needs contents cover.";
  }
  if (h.moreAccommodation && h.contentsFils === 0 &&
    h.buildingFils === 0) return "Larger rent and hotel cover needs " +
    "building or contents cover.";
  return null;
}

/** One line of a price: the "Why this price" rows. */
export interface HomeLine {
  id: "building" | "contents" | "belongings" | "helpers" | "liability" |
    "accidental" | "accommodation";
  label: string;
  /** Sum insured, whole fils (0 when the line has none). */
  sumFils: number;
  rateBp: number;
  /** Premium before any factor, whole fils. */
  baseFils: number;
  /** Net premium for the line, whole fils. */
  premiumFils: number;
}

export interface HomeQuote {
  insurerId: string;
  lines: readonly HomeLine[];
  netFils: number;
  vatFils: number;
  totalFils: number;
  /** Factors applied, basis points (10000 = x1). */
  emirateBp: number;
  ageBp: number;
  villaBp: number;
  securityBp: number;
}

const bp = (v: bigint, rate: number, min: number): bigint => {
  const raw = mulDiv(fils(v), BigInt(rate), 10000n, "HALF_UP");
  return raw < aed(min) ? aed(min) : raw;
};
const apply = (v: bigint, factor: number): bigint =>
  mulDiv(fils(v), BigInt(factor), 10000n, "HALF_UP");

/** The price of one insurer for the home (pure, integer fils). */
export function quoteHome(h: HomeInput, insurer: HomeInsurer): HomeQuote {
  const emirateBp = EMIRATE_FACTOR_BP[h.emirate];
  const ageBp = ageFactorBp(h.builtYear);
  const villaBp = h.dwelling === "villa" ? VILLA_CONTENTS_BP : 10000;
  const securityBp = 10000 - securityDiscountBp(h.security);
  const lines: HomeLine[] = [];
  const add = (id: HomeLine["id"], label: string, sum: number,
    rate: number, base: bigint, factors: readonly number[]): void => {
    let v = base;
    for (const f of factors) v = apply(v, f);
    lines.push({ id, label, sumFils: sum, rateBp: rate,
      baseFils: Number(base), premiumFils: Number(v) });
  };
  if (h.buildingFils > 0) {
    add("building", "Building (rebuild cost)", h.buildingFils,
      insurer.buildingBp, bp(BigInt(h.buildingFils), insurer.buildingBp,
        insurer.minBuildingAed), [emirateBp, ageBp, securityBp]);
  }
  if (h.contentsFils > 0) {
    add("contents", "Home contents", h.contentsFils, insurer.contentsBp,
      bp(BigInt(h.contentsFils), insurer.contentsBp,
        insurer.minContentsAed), [emirateBp, villaBp, securityBp]);
  }
  if (h.belongingsFils > 0) {
    add("belongings", "Personal belongings away from home",
      h.belongingsFils, insurer.belongingsBp,
      bp(BigInt(h.belongingsFils), insurer.belongingsBp,
        insurer.minBelongingsAed), []);
  }
  if (h.helpers > 0) {
    add("helpers", `Domestic helper cover, ${h.helpers} ` +
      (h.helpers === 1 ? "helper" : "helpers"), 0, 0,
    aed(insurer.helperAed) * BigInt(h.helpers), []);
  }
  if (h.liabilityAed > 0) {
    add("liability", "Third-party liability", h.liabilityAed * 100, 0,
      aed(insurer.liabilityAed[h.liabilityAed] ?? 0), []);
  }
  if (h.accidental && insurer.accidental !== "included") {
    add("accidental", "Accidental damage to contents", h.contentsFils,
      insurer.accidental, mulDiv(fils(BigInt(h.contentsFils)),
        BigInt(insurer.accidental), 10000n, "HALF_UP"), [emirateBp]);
  }
  if (h.moreAccommodation) {
    const sum = h.contentsFils > 0 ? h.contentsFils : h.buildingFils;
    add("accommodation", "Larger rent and hotel limit", 0,
      insurer.accommodationPlusBp, mulDiv(fils(BigInt(sum)),
        BigInt(insurer.accommodationPlusBp), 10000n, "HALF_UP"), []);
  }
  const net = lines.reduce((s, l) => s + l.premiumFils, 0);
  const vat = Number(mulDiv(fils(BigInt(net)), BROKER_VAT_BPS, 10000n,
    "HALF_UP"));
  return { insurerId: insurer.id, lines, netFils: net, vatFils: vat,
    totalFils: net + vat, emirateBp, ageBp, villaBp, securityBp };
}

/** Quotes of every Demo insurer, cheapest first. */
export function quoteAll(h: HomeInput): HomeQuote[] {
  return HOME_INSURERS.map((i) => quoteHome(h, i))
    .sort((a, b) => a.totalFils - b.totalFils ||
      (a.insurerId < b.insurerId ? -1 : 1));
}

/** The plain words of what a policy covers and its terms. */
export function homeDetails(h: HomeInput, insurer: HomeInsurer,
  address: string): HomeDetails {
  const emirate: Emirate = h.emirate === "dubai" ? "Dubai"
    : h.emirate === "abu-dhabi" ? "Abu Dhabi" : "Sharjah";
  const covers: { id: string; label: string; sumFils: number }[] = [];
  const A = (n: number): string => `AED ${n.toLocaleString("en-GB")}`;
  if (h.buildingFils > 0) {
    covers.push({ id: "building", label: "Building (rebuild cost)",
      sumFils: h.buildingFils });
  }
  if (h.contentsFils > 0) {
    covers.push({ id: "contents", label: "Home contents",
      sumFils: h.contentsFils });
  }
  if (h.belongingsFils > 0) {
    covers.push({ id: "belongings",
      label: "Personal belongings away from home",
      sumFils: h.belongingsFils });
  }
  if (h.helpers > 0) {
    covers.push({ id: "helpers", label: `Domestic helper accident ` +
      `cover (${h.helpers})`, sumFils: 5_000_000 * h.helpers });
  }
  if (h.liabilityAed > 0) {
    covers.push({ id: "liability", label: "Third-party liability",
      sumFils: h.liabilityAed * 100 });
  }
  const excess: string[] = [];
  if (h.contentsFils > 0 || h.belongingsFils > 0) {
    excess.push(`Contents and belongings: ${A(insurer.excessContentsAed)}` +
      " each claim");
  }
  if (h.buildingFils > 0) {
    excess.push(`Building: ${A(insurer.excessBuildingAed)} each claim`);
  }
  const acc = h.moreAccommodation ? insurer.accommodationPlusAed
    : insurer.accommodationAed;
  const terms: string[] = [
    `One item of contents is paid up to ${A(insurer.itemLimitAed)}`,
    `Rent and hotel while you cannot live at home: up to ${A(acc)}`,
    "Covered: fire, water damage from pipes and appliances, theft with " +
      "signs of forced entry, storm and flood",
    h.accidental || insurer.accidental === "included"
      ? "Accidental damage to contents is covered"
      : "Accidental damage to contents is not covered",
    "Wear and tear, and loss without a trace, are not covered",
  ];
  if (h.belongingsFils > 0) {
    terms.push("Belongings away from home: phones, laptops, jewellery " +
      "and bags, anywhere in the UAE and on trips under 30 days");
  }
  return { address, emirate, dwelling: h.dwelling, tenure: h.tenure,
    areaSqm: h.areaSqm, builtYear: h.builtYear, covers, excess, terms };
}

/** Policy number style: insurer code, year, five digits, P. */
export const HOME_PFX: Readonly<Record<string, string>> = {
  "ins-najma": "NJM", "ins-wahat": "WHT", "ins-sadaf": "SDF",
  "ins-ofuq": "OFQ" };

/** A seeded home policy for an existing client (fictional). */
export interface HomeSeedSpec {
  id: string;
  clientId: string;
  insurerId: string;
  address: string;
  input: HomeInput;
  /** Days from the demo day to the end of cover (can be far ahead). */
  endInDays: number;
}

const base = (o: Partial<HomeInput>): HomeInput => ({
  emirate: "dubai", dwelling: "apartment", tenure: "tenant", areaSqm: 110,
  builtYear: 2016, security: ["smoke"], buildingFils: 0,
  contentsFils: Number(aed(120_000)), belongingsFils: 0, helpers: 0,
  liabilityAed: 0, accidental: false, moreAccommodation: false, ...o });

export const HOME_SEEDS: readonly HomeSeedSpec[] = [
  { id: "pol-hm-s1", clientId: "cli-026", insurerId: "ins-wahat",
    address: "Apartment 1204, Demo Gardens Tower, Al Reem Island, " +
      "Abu Dhabi",
    input: base({ emirate: "abu-dhabi", areaSqm: 95, builtYear: 2018,
      security: ["smoke", "guard"],
      contentsFils: Number(aed(90_000)),
      belongingsFils: Number(aed(15_000)) }),
    endInDays: 12 },
  { id: "pol-hm-s2", clientId: "cli-041", insurerId: "ins-sadaf",
    address: "Villa 31, Demo Palms Community, Khalifa City, Abu Dhabi",
    input: base({ emirate: "abu-dhabi", dwelling: "villa",
      tenure: "owner", areaSqm: 420, builtYear: 2012,
      security: ["alarm", "cctv", "smoke"],
      buildingFils: Number(aed(2_400_000)),
      contentsFils: Number(aed(380_000)),
      belongingsFils: Number(aed(40_000)), helpers: 1,
      liabilityAed: 250_000 }),
    endInDays: 26 },
  { id: "pol-hm-s3", clientId: "cli-036", insurerId: "ins-najma",
    address: "Villa 8, Demo Meadows Community, Arabian Ranches, Dubai",
    input: base({ dwelling: "villa", tenure: "owner", areaSqm: 330,
      builtYear: 2019, security: ["alarm", "smoke"],
      buildingFils: Number(aed(1_650_000)),
      contentsFils: Number(aed(260_000)), helpers: 2,
      accidental: true, liabilityAed: 100_000 }),
    endInDays: 42 },
  { id: "pol-hm-s4", clientId: "cli-016", insurerId: "ins-ofuq",
    address: "Villa 22, Demo Oasis Community, Yas Island, Abu Dhabi",
    input: base({ emirate: "abu-dhabi", dwelling: "villa",
      tenure: "owner", areaSqm: 380, builtYear: 2015,
      security: ["alarm", "smoke"],
      buildingFils: Number(aed(2_100_000)),
      contentsFils: Number(aed(320_000)), helpers: 1,
      liabilityAed: 250_000 }),
    endInDays: 330 },
  { id: "pol-hm-s5", clientId: "cli-053", insurerId: "ins-najma",
    address: "Villa 8, Demo Meadows Community, Al Reef, Abu Dhabi",
    input: base({ emirate: "abu-dhabi", dwelling: "villa",
      tenure: "owner", areaSqm: 300, builtYear: 2020,
      security: ["alarm", "cctv", "smoke"],
      buildingFils: Number(aed(1_800_000)),
      contentsFils: Number(aed(250_000)),
      belongingsFils: Number(aed(25_000)), helpers: 1,
      liabilityAed: 100_000 }),
    endInDays: 350 },
];

/** First day and last day of the seeded policies, from the demo day. */
export function seedTerm(today: string, spec: HomeSeedSpec):
  { start: string; end: string } {
  const end = addDays(today, spec.endInDays);
  return { start: addDays(end, -364), end };
}

export type { Fils };

/** The commission rate an insurer pays on a line, basis points. Home
 * rates are this file's; the data's insurers carry the other three. */
export function commissionRate(insurer: { id: string;
  commissionBps: Readonly<Record<string, bigint>> },
line: CommissionLine): bigint {
  return line === "home"
    ? BigInt(homeInsurerById(insurer.id)?.commissionBps ?? 0)
    : insurer.commissionBps[line] ?? 0n;
}
