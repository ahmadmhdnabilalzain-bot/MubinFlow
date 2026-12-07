import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import {
  addDays, ageOn, diffDays,
} from "@payroll/demo-data/broker/dates";
import {
  ageBandOf, medicalPremium,
} from "@payroll/demo-data/broker/rating-calc";
import { IN_FORCE } from "@payroll/demo-data/broker/types";
import type {
  AgeBand, BrokerBook, BrokerClient, Emirate, GroupMember, Insurer,
  MedicalPlan, Policy,
} from "@payroll/demo-data/broker/types";

/**
 * The module's data (the only file here that reads the data package;
 * the boundaries test lists it). Everything is fictional and built
 * from fixed seeds. The book is built once per page load: it never
 * reads the story, so it is a loader cache (state.reviewed.ts).
 */
export type { AgeBand, BrokerBook, BrokerClient, Emirate, GroupMember,
  Insurer, MedicalPlan, Policy };
export { addDays, ageBandOf, ageOn, diffDays, medicalPremium };

const CACHE: { book?: BrokerBook } = {};

export function book(): BrokerBook {
  return (CACHE.book ??= buildBrokerBook());
}

/** A company client that has a group medical policy. */
export interface GroupCompany {
  client: BrokerClient;
  policy: Policy;
  insurer: Insurer;
  plan: MedicalPlan;
}

export function groupCompanies(b: BrokerBook = book()): GroupCompany[] {
  return b.policies.filter((p) => p.kind === "medical_group" &&
    IN_FORCE.includes(p.status)).map((policy) => ({
    client: b.clients.find((c) => c.id === policy.clientId)!,
    policy,
    insurer: b.insurers.find((i) => i.id === policy.insurerId)!,
    plan: b.rating.medical.find((m) => m.id === policy.medicalPlanId)!,
  }));
}

export const companyOf = (id: string, b: BrokerBook = book())
  : GroupCompany | null =>
  groupCompanies(b).find((g) => g.client.id === id) ?? null;
