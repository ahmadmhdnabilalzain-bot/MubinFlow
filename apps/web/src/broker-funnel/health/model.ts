import type { Fils } from "@payroll/engine";

/**
 * The health journey's plain types: who is covered, what the buyer
 * answered, and what a sale leaves behind. Money in the stored sale is
 * whole fils as a plain number (the story is kept as JSON).
 */
export type Relation = "self" | "spouse" | "child" | "parent";
export type Gender = "female" | "male";
export type VisaEmirate = "dubai" | "abu-dhabi" | "northern";
export type SalaryBand = "lower" | "middle" | "upper";

export const RELATIONS: readonly Relation[] =
  ["self", "spouse", "child", "parent"];
export const VISA_EMIRATES: readonly VisaEmirate[] =
  ["dubai", "abu-dhabi", "northern"];
export const SALARY_BANDS: readonly SalaryBand[] =
  ["lower", "middle", "upper"];

/** Nationality group: how the insurer files the application. */
export const NATIONALITY_GROUPS = ["uae", "gcc", "arab", "south-asian",
  "east-asian", "african", "european", "american", "other"] as const;
export type NationalityGroup = (typeof NATIONALITY_GROUPS)[number];

export interface Person {
  /** Stable inside the journey: "p1", "p2", ... */
  id: string;
  relation: Relation;
  name: string;
  /** `YYYY-MM-DD`. */
  dob: string;
  gender: Gender;
}

export interface Contact {
  name: string;
  email: string;
  phone: string;
}

/** What step a collects. */
export interface Applicant {
  people: readonly Person[];
  nationality: NationalityGroup;
  emirate: VisaEmirate;
  salary: SalaryBand;
  contact: Contact;
}

export type Answer = "yes" | "no";
export type Answers = Readonly<Record<string, Answer | undefined>>;

/** One member's line in a price: the "Why this price" rows. */
export interface MemberPrice {
  personId: string;
  name: string;
  relation: Relation;
  age: number;
  band: string;
  /** The plan's premium for the band, before any loading. */
  base: Fils;
  /** The maternity loading on this member (zero when none). */
  loading: Fils;
  /** The emirate factor on this member, basis points. */
  factorBp: number;
  /** Net premium for the member: (base + loading) x factor. */
  premium: Fils;
}

export interface PlanPrice {
  members: readonly MemberPrice[];
  net: Fils;
  vat: Fils;
  total: Fils;
}

/** How the buyer paid. Simulated: nothing is charged. */
export type PayMethod = "card" | "link";

export interface SaleMember {
  id: string;
  name: string;
  relation: Relation;
  dob: string;
  gender: Gender;
  /** Net premium, whole fils. */
  premiumFils: number;
}

/** What a finished purchase leaves in the story. */
export interface OnlineSale {
  id: string;
  clientId: string;
  householdId: string;
  members: readonly SaleMember[];
  contact: Contact;
  emirate: VisaEmirate;
  nationality: NationalityGroup;
  salary: SalaryBand;
  insurerId: string;
  planId: string;
  planName: string;
  netFils: number;
  vatFils: number;
  totalFils: number;
  /** "Yes" answers: the insurer looks at the policy first. */
  review: boolean;
  boughtOn: string;
  start: string;
  end: string;
  method: PayMethod;
  receiptNo: string;
  campaignId: string | null;
  leadId: string | null;
  oppId: string | null;
  placementId: string | null;
}

/** A started quote that did not finish (listed with a follow-up). */
export interface Draft {
  id: string;
  name: string;
  email: string;
  phone: string;
  savedOn: string;
  campaignId: string | null;
  leadId: string | null;
  followUpId: string | null;
  /** True once the person bought. */
  done: boolean;
}
