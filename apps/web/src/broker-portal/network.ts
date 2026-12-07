import {
  FACILITY_DETAIL, NETWORK_GARAGES, PHARMACIES, SPECIALTIES,
  type NetworkGarage, type Settlement, type Specialty,
} from "@payroll/demo-data/broker/extra-w15b";
import type {
  BrokerBook, Emirate, NetworkTier,
} from "@payroll/demo-data/broker/types";
import type { PortalPolicy } from "./scope";
import { medicalPlan } from "./cover";

/**
 * "My network": where the plan's cover is used. Medical: the
 * hospitals, clinics and pharmacies of the plan's network tier,
 * filtered by emirate and specialty. Motor: the repair type and the
 * insurer's network garages, nearest first.
 */

export interface NetworkPlace {
  id: string;
  name: string;
  kind: "hospital" | "clinic" | "pharmacy";
  emirate: Emirate;
  specialties: readonly Specialty[];
  settlement: Settlement;
}

export const tierOf = (b: BrokerBook, p: PortalPolicy)
  : NetworkTier | undefined => medicalPlan(b, p)?.networkTier;

export function placesFor(b: BrokerBook, tier: NetworkTier,
  filter: { emirate?: Emirate | undefined;
    specialty?: Specialty | undefined } = {}): NetworkPlace[] {
  const net = b.networks.find((n) => n.tier === tier);
  const care: NetworkPlace[] = (net?.facilities ?? []).map((f) => {
    const d = FACILITY_DETAIL[f.id];
    return { id: f.id, name: f.name, kind: f.kind, emirate: f.emirate,
      specialties: d?.specialties ?? ["general"],
      settlement: d?.settlement ?? "reimbursement" };
  });
  const pharm: NetworkPlace[] = PHARMACIES
    .filter((x) => x.tiers.includes(tier)).map((x) => ({ id: x.id,
      name: x.name, kind: "pharmacy" as const, emirate: x.emirate,
      specialties: [], settlement: x.settlement }));
  return [...care, ...pharm].filter((x) =>
    (filter.emirate === undefined || x.emirate === filter.emirate)
    && (filter.specialty === undefined
      || x.specialties.includes(filter.specialty)))
    .sort((a, b2) => a.name.localeCompare(b2.name));
}

/** The garages for a motor policy, nearest first. An agency repair
 * policy sees agency workshops only; others see network garages. */
export function garagesFor(agency: boolean, emirate: Emirate | undefined)
  : NetworkGarage[] {
  return NETWORK_GARAGES
    .filter((g) => (agency ? g.repair === "agency"
      : g.repair === "network")
      && (emirate === undefined || g.emirate === emirate))
    .sort((a, b) => a.km - b.km);
}

export const EMIRATES: readonly Emirate[] =
  ["Dubai", "Abu Dhabi", "Sharjah"];
export const SPECIALTY_LIST = SPECIALTIES;

export const SPECIALTY_WORD: Record<Specialty, string> = {
  general: "General", paediatrics: "Children", maternity: "Maternity",
  cardiology: "Heart", dental: "Dental", optical: "Eyes",
  orthopaedics: "Bones and joints", dermatology: "Skin",
};

export const SETTLEMENT_WORD: Record<Settlement, string> = {
  direct_billing: "Direct billing",
  reimbursement: "Pay, then claim back",
};
