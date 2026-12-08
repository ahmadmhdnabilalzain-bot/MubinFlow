import type { Fils } from "@payroll/engine";
import type {
  AddOnKind, BrokerBook, MedicalPlan, MotorPolicyTerms, MotorRating,
  VehicleClass,
} from "./source";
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
  /** A rule that goes with the row, in small words under the value. */
  note?: string | undefined;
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
      ...(comp && r ? [{ label: "Excess", money: r.excessFils,
        ...excessNote(termsRow(b, p.id)) }] : []),
      { label: "Repairs", text: comp ? (addOnsOf(b, p).find((a) =>
        a.kind === "agency_repair")?.state === "included"
        ? "Agency repair" : "The insurer's network garages")
        : "Damage to others only" },
      { label: "Vehicles on this policy",
        text: String(p.vehicles.length) },
    ];
  }
  if (p.line === "home") return homeRows(p);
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

/** A home policy's benefits: the home, each cover with its sum
 * insured, and the excess, in plain words. */
function homeRows(p: PortalPolicy): CoverRow[] {
  const h = p.home;
  if (h === undefined) return [{ label: "Plan", text: p.planName }];
  return [
    { label: "Home", text: `${cap(h.dwelling)}, ${h.tenure === "owner"
      ? "owner" : "tenant"}, ${h.areaSqm} square metres, built ` +
      `${h.builtYear}` },
    { label: "Address", text: h.address },
    ...h.covers.map((c) => ({ label: c.label,
      money: BigInt(c.sumFils) as Fils })),
    ...h.excess.map((x) => ({ label: "Excess",
      text: x.replace(/^[^:]+: /, "") + ` (${x.split(":")[0]})` })),
  ];
}

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Terms and conditions in plain words. A fictional SAMPLE summary:
 * not an insurer's wording, and not a promise of cover. */
export interface TermsBlock { heading: string; points: readonly string[] }

export const TERMS_SAMPLE_NOTE =
  "SAMPLE - fictional. A plain summary, not an insurer's wording.";

const MOTOR_TERMS: readonly TermsBlock[] = [
  { heading: "What is covered", points: [
    "Accidental damage to your vehicle, fire and theft, as set out in "
    + "your schedule.",
    "Damage you cause to other people and their property.",
    "Cover applies to the vehicles listed on your schedule."] },
  { heading: "What you pay", points: [
    "Your excess, shown under My cover.",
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
  if (p.line === "home") return [];
  if (p.line === "motor") {
    return p.vehicles.map((v) => ({ ...base, key: `${p.id}:${v.id}`,
      kind: "vehicle" as const, holder: v.label, detail: v.plate }));
  }
  return p.people.map((x) => ({ ...base, key: `${p.id}:${x.id}`,
    kind: "person" as const, holder: x.name, detail: p.planName }));
}

export const vehicleClassWord = (c: VehicleClass): string => cap(c);

// ------------------------------------------------ terms from the book

/** One line of the terms: words, with `{money}` marking where the
 * client's own amount goes (the page draws it with Money, so "Hide
 * amounts" masks it). */
export interface TermsLine { text: string; money?: Fils | undefined }
export interface TermsSection { heading: string;
  lines: readonly TermsLine[] }

export const TERMS_DEMO_LINE =
  "Demo: sample terms, fictional; the policy wording from the insurer "
  + "is what counts.";

/** Said when the data holds no value: no cover is invented. */
/** An add-on name inside a sentence: lower case, but GCC stays GCC. */
const inSentence = (label: string): string =>
  label.startsWith("GCC") ? label : label.toLowerCase();

export const ASK_HANDLER = "Ask your account handler.";

/** The excess rule, in the words the terms use (one source). */
const EXCESS_RULE = { always: "The excess applies on every claim.",
  at_fault: "The excess applies only when you are at fault." } as const;

const excessRule = (t: MotorPolicyTerms): string =>
  t.excessAppliesWhen === "always" ? EXCESS_RULE.always
    : EXCESS_RULE.at_fault;

/** The rule beside the excess row; none when the terms are not on file. */
const excessNote = (t: MotorPolicyTerms | undefined)
  : { note?: string } => t === undefined ? {} : { note: excessRule(t) };

const line = (text: string, money?: Fils): TermsLine =>
  money === undefined ? { text } : { text, money };

const termsRow = (b: BrokerBook, id: string)
  : MotorPolicyTerms | undefined => b.motorTerms.find((t) => t.policyId === id);

/** Total-loss deduction bands, as "Up to 2 years old: 15%". */
const ageBands = (t: MotorPolicyTerms): TermsLine[] =>
  t.depreciation.map((d, i) => {
    const from = i === 0 ? 0 : t.depreciation[i - 1]!.upToYears;
    const pct = Number(d.bps) / 100;
    const age = d.upToYears >= 99 ? `Older than ${from} years`
      : `Up to ${d.upToYears} year${d.upToYears === 1 ? "" : "s"} old`;
    return line(`Total loss, deduction for age. ${age}: ${pct}%.`);
  });

function motorSections(b: BrokerBook, p: PortalPolicy): TermsSection[] {
  const t = termsRow(b, p.id);
  const comp = p.kind === "motor_comprehensive";
  const covered: TermsLine[] = [
    line(comp ? "Accidental damage to your vehicle, fire and theft."
      : "Damage you cause to other people and their property."),
    line("Cover applies to the vehicles on your schedule."),
  ];
  const pays: TermsLine[] = [];
  const happens: TermsLine[] = [
    line("Stop safely and take photos of the scene and the damage."),
    line("Start your claim under Claims; your account handler follows "
      + "it with the insurer."),
  ];
  if (t === undefined) {
    covered.push(line(`Repairs, replacement car and roadside help: `
      + ASK_HANDLER));
    pays.push(line(`Your excess: ${ASK_HANDLER}`));
    happens.push(line(`Cash settlement: ${ASK_HANDLER}`));
  } else {
    covered.push(line(t.repairType === "agency" ? "Repairs: agency repair."
      : "Repairs: the insurer's network garages."));
    covered.push(line(t.replacementCar ? "Replacement car: included."
      : "Replacement car: not included."));
    covered.push(line(t.roadsideHelp ? "Roadside help: included."
      : "Roadside help: not included."));
    pays.push(line("Excess: {money}", t.excessFils));
    pays.push(line(excessRule(t)));
    pays.push(...ageBands(t));
    happens.push(line(t.cashSettlementAllowed
      ? "Cash settlement is possible" + (t.insurerAgreementFirst
        ? ", with the insurer's agreement first." : ".")
      : "Cash settlement is not offered."));
  }
  const opt = addOnsOf(b, p).filter((a) => a.state === "optional");
  if (opt.length > 0) {
    pays.push(line("Optional add-ons cost extra: "
      + opt.map((a) => inSentence(a.label)).join(", ") + "."));
  }
  return [
    { heading: "What is covered", lines: covered },
    { heading: "What you pay", lines: pays },
    { heading: "If something happens", lines: happens },
    { heading: "Not covered", lines: [
      line("Driving without a valid licence or while unfit to drive."),
      line("Wear and tear, and faults that were already there."),
      line("Use that is not on your schedule, such as paid hire.")] },
  ];
}

function medicalSections(b: BrokerBook, p: PortalPolicy): TermsSection[] {
  const m = medicalPlan(b, p);
  const covered: TermsLine[] = [];
  const pays: TermsLine[] = [];
  if (m === undefined) {
    covered.push(line(`Your plan's limits and network: ${ASK_HANDLER}`));
    pays.push(line(`Your co-pay and deductible: ${ASK_HANDLER}`));
  } else {
    covered.push(line("Annual limit per person: {money}",
      m.annualLimitFils));
    covered.push(line(`Network: ${cap(m.networkTier)} network. Direct `
      + "billing at the places in your network."));
    covered.push(line("Waiting periods: pre-existing conditions "
      + `${months(m.waitingPeriods.preExistingMonths)}, maternity `
      + `${months(m.waitingPeriods.maternityMonths)}, chronic `
      + `conditions ${months(m.waitingPeriods.chronicMonths)}.`));
    pays.push(line(`Co-pay on outpatient visits: ${m.coPayPct}%.`));
    pays.push(line("Deductible: {money}", m.deductibleFils));
    pays.push(line("Anything above a limit, or outside the network."));
  }
  return [
    { heading: "What is covered", lines: covered },
    { heading: "What you pay", lines: pays },
    { heading: "If something happens", lines: [
      line("At a direct billing place, show your card."),
      line("Elsewhere, pay, then send the bill under Claims."),
      line("Some treatment needs the insurer's agreement first. "
        + "Ask your account handler which.")] },
    { heading: "Not covered", lines: [
      line("Treatment that is not medically needed."),
      line("Cosmetic treatment, unless your schedule says otherwise."),
      line(`The full list of exclusions: ${ASK_HANDLER}`)] },
  ];
}

/** The four terms sections of one policy, worked out from the policy's
 * own terms in the book. Pure: a missing field says what to do, never
 * invents cover. */
export const termsText = (b: BrokerBook, p: PortalPolicy)
  : TermsSection[] => p.line === "motor" ? motorSections(b, p)
  : p.line === "home" ? homeSections(p) : medicalSections(b, p);

const NOT_COVERED = /not covered/i;

/** A home policy's terms, in plain words, from the policy itself. */
function homeSections(p: PortalPolicy): TermsSection[] {
  const h = p.home;
  const asked = line(`Ask your account handler for the full wording.`);
  if (h === undefined) return [{ heading: "What is covered",
    lines: [asked] }];
  return [
    { heading: "What is covered", lines: [
      ...h.covers.map((c) => line(`${c.label}: {money}`,
        BigInt(c.sumFils) as Fils)),
      ...h.terms.filter((t) => !NOT_COVERED.test(t))
        .map((t) => line(t))] },
    { heading: "What you pay", lines: [
      ...h.excess.map((x) => line(`Excess: ${x}`)),
      line("The excess comes off each claim before the insurer pays.")] },
    { heading: "If something happens", lines: [
      line("Make the home safe and take photos of the damage."),
      line("Start a home claim under Claims: water damage, theft, fire " +
        "or accidental damage. Add the photos there."),
      line("Report a theft to the police and keep the report number.")] },
    { heading: "Not covered", lines: [
      ...h.terms.filter((t) => NOT_COVERED.test(t)).map((t) => line(t)),
      line("Anything the schedule does not list. " + ASK_HANDLER)] },
  ];
}
