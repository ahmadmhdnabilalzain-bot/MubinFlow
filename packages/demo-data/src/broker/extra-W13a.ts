import type { Emirate } from "./types";

/**
 * Supplement for the motor claims intake and garage repair screens
 * (W13a). Fictional and deterministic: no clock, no random. Every
 * garage name carries "Demo". Distances are kilometres from the middle
 * of the emirate and exist only so the sample list can be sorted.
 */

/** Which kind of repair a garage does for a policy tier. */
export type GarageTier = "agency" | "network";

export interface MotorGarage {
  id: string;
  name: string;
  emirate: Emirate;
  tier: GarageTier;
  /** Insurers that list this garage in their network (agency garages
   * work for every insurer, so the list is empty for them). */
  insurerIds: readonly string[];
  /** Kilometres from the emirate's middle (sample data). */
  distanceKm: number;
  phone: string;
}

export const MOTOR_GARAGES: readonly MotorGarage[] = [
  { id: "gar-sahab", name: "Sahab Demo Auto Works", emirate: "Dubai",
    tier: "network", insurerIds: ["ins-najma", "ins-sadaf", "ins-ofuq"],
    distanceKm: 6, phone: "+971 4 555 0101" },
  { id: "gar-dune", name: "Dune Demo Body Shop", emirate: "Dubai",
    tier: "network", insurerIds: ["ins-wahat", "ins-najma", "ins-mizan"],
    distanceKm: 11, phone: "+971 4 555 0102" },
  { id: "gar-wadi", name: "Wadi Demo Garage", emirate: "Dubai",
    tier: "network", insurerIds: ["ins-sadaf", "ins-mizan"],
    distanceKm: 18, phone: "+971 4 555 0103" },
  { id: "gar-marsa", name: "Marsa Demo Motors Service",
    emirate: "Abu Dhabi", tier: "network",
    insurerIds: ["ins-najma", "ins-wahat", "ins-ofuq"],
    distanceKm: 7, phone: "+971 2 555 0111" },
  { id: "gar-noor", name: "Noor Demo Collision Centre",
    emirate: "Abu Dhabi", tier: "network",
    insurerIds: ["ins-sadaf", "ins-mizan", "ins-najma"],
    distanceKm: 14, phone: "+971 2 555 0112" },
  { id: "gar-rimal", name: "Rimal Demo Auto Care", emirate: "Sharjah",
    tier: "network", insurerIds: ["ins-najma", "ins-wahat", "ins-sadaf"],
    distanceKm: 5, phone: "+971 6 555 0121" },
  { id: "gar-falaj", name: "Falaj Demo Repairs", emirate: "Sharjah",
    tier: "network", insurerIds: ["ins-ofuq", "ins-mizan", "ins-wahat"],
    distanceKm: 12, phone: "+971 6 555 0122" },
  { id: "gar-ag-dxb", name: "Layla Demo Motors Agency Workshop",
    emirate: "Dubai", tier: "agency", insurerIds: [], distanceKm: 9,
    phone: "+971 4 555 0141" },
  { id: "gar-ag-auh", name: "Layla Demo Motors Agency Workshop",
    emirate: "Abu Dhabi", tier: "agency", insurerIds: [], distanceKm: 10,
    phone: "+971 2 555 0142" },
  { id: "gar-ag-shj", name: "Layla Demo Motors Agency Workshop",
    emirate: "Sharjah", tier: "agency", insurerIds: [], distanceKm: 8,
    phone: "+971 6 555 0143" },
];

/**
 * The insurer's garages for one policy tier near an emirate, nearest
 * first (ties by name). A network policy gets the insurer's network
 * garages; an agency policy gets the agency workshops.
 */
export function garagesFor(tier: GarageTier, insurerId: string,
  emirate: Emirate): MotorGarage[] {
  return MOTOR_GARAGES.filter((g) => g.emirate === emirate
    && g.tier === tier
    && (tier === "agency" || g.insurerIds.includes(insurerId)))
    .sort((a, b) => a.distanceKm - b.distanceKm
      || a.name.localeCompare(b.name));
}

/** Slots the garage offers, as ISO day offsets from the demo's today
 * and a start time. Sample data: the same for every garage. */
export const GARAGE_SLOTS: readonly { dayOffset: number; time: string }[] =
  [{ dayOffset: 1, time: "09:00" }, { dayOffset: 1, time: "14:00" },
    { dayOffset: 2, time: "10:30" }, { dayOffset: 3, time: "08:30" }];

/** What the simulated police report reader finds on a sample report. */
export interface SamplePoliceReport {
  reportNumber: string;
  accidentDate: string;
  plate: string;
  /** The fault slip colour printed on the sample. */
  fault: "green" | "red" | "white";
}

const FAULTS = ["green", "red", "white"] as const;

/**
 * A fictional report for one claim: the number is built from the
 * claim's own number, the colour cycles by that number. The accident
 * date and plate are the claim's, so the reader's answer can be checked
 * against the record.
 */
export function samplePoliceReport(claimNumber: number, plate: string,
  accidentDate: string): SamplePoliceReport {
  return {
    reportNumber: `SAMPLE-${String(7000 + claimNumber)}`,
    accidentDate,
    plate,
    fault: FAULTS[claimNumber % FAULTS.length]!,
  };
}
