import type { Fils } from "@payroll/engine";
import { priceFor } from "./pricing";
import type { Applicant, PlanPrice, SalaryBand } from "./model";
import {
  INSURERS, NETWORKS, ONLINE_PLANS, PHARMACIES, TPAS, tpaForInsurer,
  type AreaOfCover, type OnlinePlan, type PlanTier,
} from "./source";

/**
 * The plan list of step b: which plans a buyer is shown, what each one
 * offers in a few plain facts, and how the list is filtered and sorted.
 * Lower-band salaries are shown the low-cost basic plans; everyone else
 * the richer tiers. Pure.
 */

/** The tiers shown for a salary band. */
export const tiersFor = (salary: SalaryBand): readonly PlanTier[] =>
  salary === "lower" ? ["basic"] : ["essential", "enhanced", "premier"];

export const plansFor = (salary: SalaryBand): readonly OnlinePlan[] =>
  ONLINE_PLANS.filter((p) => tiersFor(salary).includes(p.tier));

export interface NetworkCounts {
  name: string;
  hospitals: number;
  clinics: number;
  pharmacies: number;
}

/** The hospitals, clinics and pharmacies of a plan's network tier. */
export function networkOf(plan: OnlinePlan): NetworkCounts {
  const net = NETWORKS.find((n) => n.tier === plan.networkTier);
  const care = net?.facilities ?? [];
  return { name: net?.name ?? "Network",
    hospitals: care.filter((f) => f.kind === "hospital").length,
    clinics: care.filter((f) => f.kind === "clinic").length,
    pharmacies: PHARMACIES.filter((x) =>
      x.tiers.includes(plan.networkTier)).length };
}

export const insurerName = (id: string): string =>
  INSURERS.find((i) => i.id === id)?.name ?? "Insurer";

/** The health administrator the insurer works with. */
export const administratorOf = (insurerId: string): string =>
  TPAS.find((t) => t.id === tpaForInsurer(insurerId))?.name ?? "";

export const AREA_WORD: Record<AreaOfCover, string> = {
  uae: "UAE",
  worldwide_ex_us: "Worldwide excluding the USA and Canada",
  worldwide: "Worldwide",
};

export const TIER_WORD: Record<PlanTier, string> = {
  basic: "Basic", essential: "Essential", enhanced: "Enhanced",
  premier: "Premier",
};

/** A plan with its price for this family. */
export interface Offer {
  plan: OnlinePlan;
  price: PlanPrice;
}

export function offers(a: Applicant, today: string): Offer[] {
  return plansFor(a.salary).flatMap((plan) => {
    const price = priceFor(plan, a, today);
    return price === null ? [] : [{ plan, price }];
  });
}

export type SortKey = "price-up" | "price-down" | "limit";
export interface Filter {
  insurer: string;
  tier: PlanTier | "all";
  area: AreaOfCover | "all";
  maternity: boolean;
  sort: SortKey;
}

export const NO_FILTER: Filter = { insurer: "all", tier: "all",
  area: "all", maternity: false, sort: "price-up" };

const cmp = (a: Fils, b: Fils): number => (a < b ? -1 : a > b ? 1 : 0);

export function visible(all: readonly Offer[], f: Filter): Offer[] {
  const rows = all.filter((o) =>
    (f.insurer === "all" || o.plan.insurerId === f.insurer) &&
    (f.tier === "all" || o.plan.tier === f.tier) &&
    (f.area === "all" || o.plan.area === f.area) &&
    (!f.maternity || o.plan.maternityLimitFils !== null));
  const by: Record<SortKey, (a: Offer, b: Offer) => number> = {
    "price-up": (a, b) => cmp(a.price.total, b.price.total),
    "price-down": (a, b) => cmp(b.price.total, a.price.total),
    limit: (a, b) => cmp(b.plan.annualLimitFils, a.plan.annualLimitFils)
      || cmp(a.price.total, b.price.total),
  };
  return rows.sort((a, b) => by[f.sort](a, b) ||
    a.plan.id.localeCompare(b.plan.id));
}

/** Up to three plans can be set side by side. */
export const MAX_COMPARE = 3;

export function toggleCompare(ids: readonly string[], id: string): string[] {
  if (ids.includes(id)) return ids.filter((x) => x !== id);
  return ids.length >= MAX_COMPARE ? [...ids] : [...ids, id];
}
