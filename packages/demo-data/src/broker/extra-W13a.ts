import type { Emirate, Garage, PoliceReportFacts } from "./types";

/**
 * Supplement for the motor claims intake and garage repair screens
 * (W13a). Fictional and deterministic: no clock, no random. F0b's
 * garage list has one garage per insurer, emirate and repair type; a
 * list of one is no choice, so this adds more, in the same shape, with
 * "Demo" in every name. Distances are kilometres from the middle of the
 * emirate and exist only so the sample list can be sorted.
 */
interface ExtraGarage {
  slug: string;
  name: string;
  emirate: Emirate;
  agency: boolean;
  insurers: readonly string[];
  distanceKm: number;
}

const ALL = ["ins-najma", "ins-wahat", "ins-sadaf", "ins-ofuq",
  "ins-mizan"];

const EXTRA: readonly ExtraGarage[] = [
  { slug: "rimal", name: "Rimal Demo Auto Care", emirate: "Sharjah",
    agency: false, insurers: ALL, distanceKm: 5 },
  { slug: "falaj", name: "Falaj Demo Repairs", emirate: "Sharjah",
    agency: false, insurers: ALL, distanceKm: 12 },
  { slug: "noor", name: "Noor Demo Collision Centre",
    emirate: "Abu Dhabi", agency: false, insurers: ALL, distanceKm: 9 },
  { slug: "tilal", name: "Tilal Demo Body Works", emirate: "Abu Dhabi",
    agency: false, insurers: ALL, distanceKm: 15 },
  { slug: "bahar", name: "Bahar Demo Auto Works", emirate: "Dubai",
    agency: false, insurers: ALL, distanceKm: 4 },
  { slug: "creek", name: "Creek Demo Motor Repairs", emirate: "Dubai",
    agency: false, insurers: ALL, distanceKm: 14 },
  { slug: "layla-dxb", name: "Layla Demo Motors Agency Workshop",
    emirate: "Dubai", agency: true, insurers: ALL, distanceKm: 9 },
  { slug: "layla-auh", name: "Layla Demo Motors Agency Workshop",
    emirate: "Abu Dhabi", agency: true, insurers: ALL, distanceKm: 10 },
  { slug: "layla-shj", name: "Layla Demo Motors Agency Workshop",
    emirate: "Sharjah", agency: true, insurers: ALL, distanceKm: 8 },
];

/** F0b's garages are not changed: these are added beside them. */
export const EXTRA_GARAGES: readonly Garage[] = EXTRA.flatMap((g) =>
  g.insurers.map((ins) => ({ id: `gar-x-${g.slug}-${ins.slice(4)}`,
    insurerId: ins, name: g.name, emirate: g.emirate, agency: g.agency,
    distanceKm: g.distanceKm })));

/** Slots the garage offers, as day offsets from the demo's today and a
 * start time. Sample data: the same for every garage. */
export const GARAGE_SLOTS: readonly { dayOffset: number; time: string }[] =
  [{ dayOffset: 1, time: "09:00" }, { dayOffset: 1, time: "14:00" },
    { dayOffset: 2, time: "10:30" }, { dayOffset: 3, time: "08:30" }];

const FAULTS = ["green", "red", "white"] as const;

/**
 * What the simulated police report reader finds on a sample report for
 * a claim started here: the number is built from the claim's own number
 * and the colour cycles by that number. The accident date and plate are
 * the record's, so the reader's answer can be checked against it.
 */
export function samplePoliceReport(claimNumber: number, plate: string,
  accidentDate: string): PoliceReportFacts {
  return {
    reportNo: `DEMO-AR-2026-${String(9000 + claimNumber)}`,
    reportDate: accidentDate,
    plate,
    faultSlip: FAULTS[claimNumber % FAULTS.length]!,
  };
}
