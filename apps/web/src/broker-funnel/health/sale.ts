import type { Fils } from "@payroll/engine";
import type {
  Applicant, Answers, OnlineSale, PayMethod, PlanPrice, SaleMember,
} from "./model";
import { needsReview, complete } from "./declaration";
import { ageOn, priceFor } from "./pricing";
import { addDays, ONLINE_PLANS, type OnlinePlan } from "./source";

/**
 * What a purchase leaves behind, built from the buyer's answers. The
 * price is always worked out again from the plan and the family here,
 * never trusted from the screen. Ids follow the order of sales, so a
 * replay or a reload gives the same ones. Pure.
 */

export interface BuyInput {
  applicant: Applicant;
  planId: string;
  answers: Answers;
  method: PayMethod;
  campaignId: string | null;
  on: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+$/;
const PHONE = /^[+0-9 ()-]{7,}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const emailOk = (e: string): boolean => EMAIL.test(e.trim());
export const phoneOk = (p: string): boolean => PHONE.test(p.trim());

/** What is wrong with the applicant, or null when the sale may go on. */
export function applicantProblem(a: Applicant, today: string):
  string | null {
  if (a.people.filter((p) => p.relation === "self").length !== 1) {
    return "One main member is needed.";
  }
  if (a.people.length > 8) return "At most eight members.";
  for (const p of a.people) {
    if (p.name.trim() === "") return "Every member needs a name.";
    if (DAY.test(p.dob) && p.dob > today) {
      return `The date of birth of ${p.name} is after today. A baby ` +
        "can be added once born.";
    }
    if (!DAY.test(p.dob)) return `Check the date of birth of ${p.name}.`;
  }
  for (const p of a.people) {
    const age = ageOn(p.dob, today);
    if (p.relation === "child" && age > 25) {
      return `${p.name} is over 25: add them as another member.`;
    }
    if (p.relation === "spouse" && age < 18) {
      return `Check the date of birth of ${p.name}.`;
    }
  }
  if (a.contact.name.trim() === "") return "A contact name is needed.";
  if (!emailOk(a.contact.email)) return "Check the email address.";
  if (!phoneOk(a.contact.phone)) return "Check the phone number.";
  return null;
}

export const planById = (id: string): OnlinePlan | undefined =>
  ONLINE_PLANS.find((p) => p.id === id);

const pad = (n: number, w: number): string => String(n).padStart(w, "0");

/** The sale for a purchase, or null when something is invalid. */
export function buildSale(b: BuyInput, seq: number): {
  sale: OnlineSale; price: PlanPrice; plan: OnlinePlan } | null {
  const plan = planById(b.planId);
  if (plan === undefined || applicantProblem(b.applicant, b.on) !== null ||
    !complete(b.answers)) return null;
  const price = priceFor(plan, b.applicant, b.on);
  if (price === null) return null;
  const n = pad(seq, 4);
  const clientId = `cli-ol-${n}`;
  const members: SaleMember[] = b.applicant.people.map((p, i) => ({
    id: p.relation === "self" ? clientId : `${clientId}-p${i + 1}`,
    name: p.name.trim(), relation: p.relation, dob: p.dob,
    gender: p.gender,
    premiumFils: Number(price.members[i]!.premium) }));
  const sale: OnlineSale = { id: `onl-${n}`, clientId,
    householdId: `hh-ol-${n}`, members, contact: { ...b.applicant.contact,
      name: b.applicant.contact.name.trim(),
      email: b.applicant.contact.email.trim(),
      phone: b.applicant.contact.phone.trim() },
    emirate: b.applicant.emirate, nationality: b.applicant.nationality,
    salary: b.applicant.salary, insurerId: plan.insurerId,
    planId: plan.id, planName: plan.name, netFils: Number(price.net),
    vatFils: Number(price.vat), totalFils: Number(price.total),
    review: needsReview(b.answers), boughtOn: b.on, start: b.on,
    end: addDays(b.on, 364), method: b.method,
    receiptNo: `RC-ON-${n}`, campaignId: b.campaignId, leadId: null,
    oppId: null, placementId: null };
  return { sale, price, plan };
}

export const asFils = (n: number): Fils => BigInt(n) as Fils;
