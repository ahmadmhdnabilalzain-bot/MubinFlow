import type { Fils } from "@payroll/engine";
import type {
  AddOnKind, BrokerBook, MedicalPlan, MotorRating, VehicleClass,
} from "@payroll/demo-data/broker/types";
import type { PortalPolicy } from "./scope";

/**
 * "My cover" facts for one policy: benefits and limits, excess,
 * add-ons (from the insurer's rating facts), the plain-words terms
 * (a fictional SAMPLE summary, never an insurer's wording) and the
 * digital insurance cards. Pure: no clock, no screen.
 */

/** One line of the benefits table: words, or an amount (never both). */
export interface CoverRow {
  label: string;
  text?: string | undefined;
  money?: Fils | undefined;
}

export type AddOnState = "included" | "optional" | "not_offered";

export interface AddOnRow {
  kind: AddOnKind;
  label: string;
  state: AddOnState;
  priceFils: Fils;
}

export const ADDON_LABEL: Record<AddOnKind, string> = {
  agency_repair: "Agency repair",
  roadside_help: "Roadside help",
  replacement_car: "Replacement car",
  personal_accident: "Personal accident (driver and passengers)",
  gcc_cover: "GCC cover",
  off_road: "Off-road cover",
};

const motorRating = (b: BrokerBook, insurerId: string)
  : MotorRating | undefined =>
  b.rating.motor.find((m) => m.insurerId === insurerId);

export const medicalPlan = (b: BrokerBook, p: PortalPolicy)
  : MedicalPlan | undefined =>
  b.rating.medical.find((m) => m.id === p.medicalPlanId);

export function addOnsOf(b: BrokerBook, p: PortalPolicy): AddOnRow[] {
  if (p.line !== "motor") return [];
  return (motorRating(b, p.insurerId)?.addOns ?? []).map((a) => ({
    kind: a.kind, label: ADDON_LABEL[a.kind], state: a.mode,
    priceFils: a.priceFils }));
}

const months = (n: number): string =>
  n === 0 ? "None" : `${n} month${n === 1 ? "" : "s"}`;

/** Benefits and limits, in the order a client reads them. */
export function benefitRows(b: BrokerBook, p: PortalPolicy): CoverRow[] {
  if (p.line === "motor") {
    const r = motorRating(b, p.insurerId);
    const comp = p.kind === "motor_comprehensive";
    return [
      { label: "Cover type", text: comp ? "Comprehensive"
        : "Third party liability" },
      ...(comp ? [{ label: "Agreed vehicle value",
        money: p.sumInsuredFils }] : []),
      ...(comp && r ? [{ label: "Excess on each claim",
        money: r.excessFils }] : []),
      { label: "Repairs", text: comp ? (addOnsOf(b, p).find((a) =>
        a.kind === "agency_repair")?.state === "included"
        ? "Agency repair" : "The insurer's network garages")
        : "Damage to others only" },
      { label: "Vehicles on this policy",
        text: String(p.vehicles.length) },
    ];
  }
  const m = medicalPlan(b, p);
  if (!m) return [{ label: "Plan", text: p.planName }];
  return [
    { label: "Annual limit per person", money: m.annualLimitFils },
    { label: "Network", text: `${cap(m.networkTier)} network` },
    { label: "Co-pay on outpatient visits", text: `${m.coPayPct}%` },
    { label: "Deductible", money: m.deductibleFils },
    { label: "Maternity", ...(m.maternityLimitFils === null
      ? { text: "Not covered" } : { money: m.maternityLimitFils }) },
    { label: "Dental", money: m.dentalLimitFils },
    { label: "Optical", money: m.opticalLimitFils },
    { label: "Waiting: pre-existing conditions",
      text: months(m.waitingPeriods.preExistingMonths) },
    { label: "Waiting: maternity",
      text: months(m.waitingPeriods.maternityMonths) },
    { label: "Waiting: chronic conditions",
      text: months(m.waitingPeriods.chronicMonths) },
  ];
}

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Terms and conditions in plain words. A fictional SAMPLE summary:
 * not an insurer's wording, and not a promise of cover. */
export interface TermsBlock { heading: string; points: readonly string[] }

export const TERMS_SAMPLE_NOTE =
  "SAMPLE - fictional. A plain summary for the demo, not an insurer's "
  + "wording. Your policy schedule and the insurer's own wording "
  + "decide what is covered.";

const MOTOR_TERMS: readonly TermsBlock[] = [
  { heading: "What is covered", points: [
    "Accidental damage to your vehicle, fire and theft, as set out in "
    + "your schedule.",
    "Damage you cause to other people and their property.",
    "Cover applies to the vehicles listed on your schedule."] },
  { heading: "What you pay", points: [
    "The excess on each claim, shown under My cover.",
    "Anything outside the cover or limits in your schedule."] },
  { heading: "If something happens", points: [
    "Stop safely and get a police accident report where one is "
    + "needed.",
    "Take photos of the scene and the damage.",
    "Start your claim under Claims and your account handler follows "
    + "it with the insurer."] },
  { heading: "Not covered", points: [
    "Driving without a valid licence or while unfit to drive.",
    "Wear and tear, and faults that were already there.",
    "Use that is not on your schedule, such as paid hire."] },
];

const MEDICAL_TERMS: readonly TermsBlock[] = [
  { heading: "What is covered", points: [
    "Treatment inside the annual limit shown under My cover.",
    "Visits and stays at places in your plan's network.",
    "Maternity, dental and optical only where your plan lists a "
    + "limit."] },
  { heading: "What you pay", points: [
    "The co-pay on outpatient visits and any deductible.",
    "Anything above a limit, or outside the network where your plan "
    + "does not allow it."] },
  { heading: "Waiting periods", points: [
    "Some cover starts only after a waiting period; the months are "
    + "shown under My cover."] },
  { heading: "How to claim", points: [
    "At a direct billing place, show your card; the insurer pays "
    + "the place.",
    "Elsewhere, pay, then send the bill under Claims for "
    + "reimbursement.",
    "Some treatment needs the insurer's agreement first."] },
  { heading: "Not covered", points: [
    "Treatment that is not medically needed.",
    "Cosmetic treatment, unless your schedule says otherwise."] },
];

export const termsOf = (p: PortalPolicy): readonly TermsBlock[] =>
  p.line === "motor" ? MOTOR_TERMS : MEDICAL_TERMS;

/** A digital insurance card: one per insured person or vehicle. */
export interface InsuranceCard {
  key: string;
  policyId: string;
  kind: "person" | "vehicle";
  holder: string;
  /** Plate for a vehicle; plan name for a person. */
  detail: string;
  policyNo: string;
  insurerName: string;
  validUntil: string;
}

export function cardsOf(p: PortalPolicy): InsuranceCard[] {
  const base = { policyId: p.id, policyNo: p.policyNo,
    insurerName: p.insurerName, validUntil: p.end };
  if (p.line === "motor") {
    return p.vehicles.map((v) => ({ ...base, key: `${p.id}:${v.id}`,
      kind: "vehicle" as const, holder: v.label, detail: v.plate }));
  }
  return p.people.map((x) => ({ ...base, key: `${p.id}:${x.id}`,
    kind: "person" as const, holder: x.name, detail: p.planName }));
}

export const vehicleClassWord = (c: VehicleClass): string => cap(c);
