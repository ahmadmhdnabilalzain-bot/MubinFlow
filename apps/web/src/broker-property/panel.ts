import type { Activity, CoverCode } from "./types";

/**
 * The Demo insurers that write company property, with the figures each
 * one rates on (all SAMPLE figures, set inside the ranges in the PL2
 * report). `factorBp` scales every rate (10000 = 1.00). Insurers keep
 * their ids from the broker data set; nothing here changes that data.
 */
export interface PropertyInsurer {
  id: string;
  name: string;
  factorBp: number;
  /** Activities the insurer will write. */
  writes: readonly Activity[];
  /** Deductible per loss in whole AED, by activity. */
  deductibleAed: Readonly<Record<Activity, number>>;
  /** Machinery breakdown deductible, whole AED. */
  mbDeductibleAed: number;
  /** Flood and water damage: covered, or an extension to ask for. */
  flood: "covered" | "extension";
  /** Commission on the net premium, basis points (SAMPLE). */
  commissionBps: number;
  /** Days of credit the insurer gives for the premium. */
  creditDays: number;
}

const ALL: readonly Activity[] = ["office", "retail", "warehouse",
  "light-factory", "heavy-factory"];

export const PROPERTY_INSURERS: readonly PropertyInsurer[] = [
  { id: "ins-najma", name: "Najma Demo Insurance", factorBp: 10000,
    writes: ALL, flood: "covered", commissionBps: 1500, creditDays: 30,
    deductibleAed: { office: 1000, retail: 1000, warehouse: 5000,
      "light-factory": 7500, "heavy-factory": 15000 },
    mbDeductibleAed: 10000 },
  { id: "ins-wahat", name: "Wahat Demo Takaful", factorBp: 9200,
    writes: ["office", "retail", "warehouse", "light-factory"],
    flood: "extension", commissionBps: 1400, creditDays: 45,
    deductibleAed: { office: 1500, retail: 1500, warehouse: 5000,
      "light-factory": 10000, "heavy-factory": 0 },
    mbDeductibleAed: 12500 },
  { id: "ins-sadaf", name: "Sadaf Demo Assurance", factorBp: 10800,
    writes: ALL, flood: "covered", commissionBps: 1250, creditDays: 30,
    deductibleAed: { office: 1000, retail: 1000, warehouse: 5000,
      "light-factory": 7500, "heavy-factory": 12500 },
    mbDeductibleAed: 7500 },
  { id: "ins-ofuq", name: "Ofuq Demo Insurance", factorBp: 11500,
    writes: ["office", "retail", "warehouse"], flood: "covered",
    commissionBps: 1600, creditDays: 60,
    deductibleAed: { office: 500, retail: 750, warehouse: 2500,
      "light-factory": 0, "heavy-factory": 0 },
    mbDeductibleAed: 0 },
];

export const insurerById = (id: string): PropertyInsurer | undefined =>
  PROPERTY_INSURERS.find((i) => i.id === id);

/** Covers that each line of business offers. */
export const COVERS_OF: Readonly<Record<"office" | "factory",
  readonly CoverCode[]>> = {
  office: ["par", "bi", "money", "fidelity", "liability"],
  factory: ["par", "fire", "mb", "bi", "transit"],
};

/** The covers a line starts with when the form opens. */
export const DEFAULT_COVERS: Readonly<Record<"office" | "factory",
  readonly CoverCode[]>> = {
  office: ["par", "bi", "liability"],
  factory: ["par", "mb", "bi"],
};
