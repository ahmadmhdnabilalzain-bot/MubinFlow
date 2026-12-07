import type { Emirate, NetworkTier } from "./types";

/**
 * Supplement for the client portal (W15b): what the client sees in
 * "My network". FICTIONAL: every name is invented and carries "Demo".
 * Facilities themselves come from `reference.ts`; this file only adds
 * what a client filters by (specialty, how the bill is settled),
 * pharmacies, and the insurer's network garages. Distances are sample
 * figures, whole kilometres from the middle of the emirate.
 */

export type Specialty =
  | "general" | "paediatrics" | "maternity" | "cardiology"
  | "dental" | "optical" | "orthopaedics" | "dermatology";

export const SPECIALTIES: readonly Specialty[] = [
  "general", "paediatrics", "maternity", "cardiology", "dental",
  "optical", "orthopaedics", "dermatology"];

/** How a visit is paid: the insurer pays the place, or the member
 * pays and claims the money back. */
export type Settlement = "direct_billing" | "reimbursement";

/** Specialties and settlement per facility id (see reference.ts). */
export const FACILITY_DETAIL: Readonly<Record<string,
  { specialties: readonly Specialty[]; settlement: Settlement }>> = {
  "net-premier-01": { specialties: ["general", "paediatrics",
    "maternity", "orthopaedics"], settlement: "direct_billing" },
  "net-premier-02": { specialties: ["general", "cardiology",
    "dermatology"], settlement: "direct_billing" },
  "net-premier-03": { specialties: ["general", "cardiology",
    "orthopaedics"], settlement: "direct_billing" },
  "net-premier-04": { specialties: ["maternity", "paediatrics",
    "general"], settlement: "direct_billing" },
  "net-premier-05": { specialties: ["general", "paediatrics",
    "dental"], settlement: "direct_billing" },
  "net-premier-06": { specialties: ["cardiology"],
    settlement: "direct_billing" },
  "net-standard-01": { specialties: ["general", "maternity",
    "paediatrics"], settlement: "direct_billing" },
  "net-standard-02": { specialties: ["general", "dental", "optical"],
    settlement: "direct_billing" },
  "net-standard-03": { specialties: ["general", "orthopaedics"],
    settlement: "direct_billing" },
  "net-standard-04": { specialties: ["general", "paediatrics"],
    settlement: "reimbursement" },
  "net-standard-05": { specialties: ["general", "maternity",
    "paediatrics"],
    settlement: "direct_billing" },
  "net-standard-06": { specialties: ["general", "dermatology",
    "orthopaedics"],
    settlement: "reimbursement" },
  "net-essential-01": { specialties: ["general", "dental"],
    settlement: "direct_billing" },
  "net-essential-02": { specialties: ["general", "optical"],
    settlement: "direct_billing" },
  "net-essential-03": { specialties: ["general"],
    settlement: "reimbursement" },
  "net-essential-04": { specialties: ["general", "paediatrics"],
    settlement: "direct_billing" },
  "net-essential-05": { specialties: ["general"],
    settlement: "reimbursement" },
  "net-essential-06": { specialties: ["general", "maternity"],
    settlement: "direct_billing" },
};

export interface Pharmacy {
  id: string;
  name: string;
  emirate: Emirate;
  /** Tiers whose members can use it. */
  tiers: readonly NetworkTier[];
  settlement: Settlement;
}

const ALL: readonly NetworkTier[] = ["premier", "standard", "essential"];

export const PHARMACIES: readonly Pharmacy[] = [
  { id: "ph-01", name: "Rahma Demo Pharmacy", emirate: "Dubai",
    tiers: ALL, settlement: "direct_billing" },
  { id: "ph-02", name: "Sidra Demo Pharmacy", emirate: "Dubai",
    tiers: ["premier", "standard"], settlement: "direct_billing" },
  { id: "ph-03", name: "Wafa Demo Pharmacy", emirate: "Abu Dhabi",
    tiers: ALL, settlement: "direct_billing" },
  { id: "ph-04", name: "Jood Demo Pharmacy", emirate: "Abu Dhabi",
    tiers: ["premier"], settlement: "reimbursement" },
  { id: "ph-05", name: "Amal Demo Pharmacy", emirate: "Sharjah",
    tiers: ALL, settlement: "direct_billing" },
  { id: "ph-06", name: "Fajr Demo Pharmacy", emirate: "Sharjah",
    tiers: ["standard", "essential"], settlement: "reimbursement" },
];

export interface NetworkGarage {
  id: string;
  name: string;
  emirate: Emirate;
  /** Agency (brand dealer) workshop, or an independent one in the
   * insurer's network. */
  repair: "agency" | "network";
  /** Sample distance in whole kilometres. */
  km: number;
  /** Open hours as plain text. */
  hours: string;
}

export const NETWORK_GARAGES: readonly NetworkGarage[] = [
  { id: "gar-01", name: "Sahab Demo Auto Works", emirate: "Dubai",
    repair: "network", km: 6, hours: "Sat to Thu, 8am to 6pm" },
  { id: "gar-02", name: "Dune Demo Body Shop", emirate: "Dubai",
    repair: "network", km: 11, hours: "Sat to Thu, 8am to 7pm" },
  { id: "gar-03", name: "Falcon Demo Agency Service", emirate: "Dubai",
    repair: "agency", km: 9, hours: "Sat to Thu, 8am to 6pm" },
  { id: "gar-04", name: "Wadi Demo Garage", emirate: "Abu Dhabi",
    repair: "network", km: 5, hours: "Sat to Thu, 8am to 6pm" },
  { id: "gar-05", name: "Oryx Demo Agency Service", emirate: "Abu Dhabi",
    repair: "agency", km: 14, hours: "Sat to Thu, 7am to 5pm" },
  { id: "gar-06", name: "Marsa Demo Motors Service", emirate: "Sharjah",
    repair: "network", km: 4, hours: "Sat to Thu, 8am to 8pm" },
  { id: "gar-07", name: "Najd Demo Agency Service", emirate: "Sharjah",
    repair: "agency", km: 12, hours: "Sat to Thu, 8am to 6pm" },
];
