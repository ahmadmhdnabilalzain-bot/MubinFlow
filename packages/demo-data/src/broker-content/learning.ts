import { registerContent } from "../content-registry";
import { deptLabel, hqWord } from "../workforce";
import type {
  SkillItem,
  TalentPlanRow,
  TrainingCourse,
} from "../wpd-talent";

/**
 * The broker's skills, courses and training plans (broker edition,
 * DB4). The shipped bank tables live in wpd-talent.ts and stay as
 * they are; wpd-talent reads these through `content()` only when the
 * broker is the active workforce. Every name is a broker's: client
 * service, quotation and placement, claims, complaints, motor and
 * medical cover. Nothing here names an insurer, a TPA, a regulator or
 * a certification. Written in English only (Arabic is parked).
 */

/** P63 skills for a broker. Keys (sk-*) are shared with the bank. */
const SKILLS: readonly SkillItem[] = [
  { id: "sk-customer", name: "Client service", family: "Office" },
  { id: "sk-cash", name: "Policy issuing and receipts control",
    family: "Operations" },
  { id: "sk-payments", name: "Premium collections",
    family: "Operations" },
  { id: "sk-recon", name: "Reconciliation", family: "Operations" },
  { id: "sk-credit", name: "Quotation and placement", family: "Sales" },
  { id: "sk-clients", name: "Client relationships", family: "Accounts" },
  { id: "sk-aml", name: "Anti-money-laundering checks",
    family: "Risk and conduct" },
  { id: "sk-claims", name: "Claims handling", family: "Claims" },
  { id: "sk-complaints", name: "Complaint handling",
    family: "Risk and conduct" },
  { id: "sk-reporting", name: "Management reporting", family: "Finance" },
  { id: "sk-people", name: "People records and pay", family: "HR" },
  { id: "sk-systems", name: "Systems administration", family: "IT" },
  { id: "sk-leading", name: "Leading a team", family: "Management" },
  { id: "sk-data", name: "Client data protection", family: "All staff" },
];

/** Which skills each department needs (keys are the bank's codes). */
const DEPT_SKILLS: Record<string, string[]> = {
  exec: ["sk-reporting"], retail: ["sk-customer", "sk-cash"],
  corp: ["sk-clients", "sk-credit"], ops: ["sk-payments", "sk-recon"],
  credit: ["sk-claims", "sk-aml"],
  compliance: ["sk-complaints", "sk-aml", "sk-reporting"],
  fin: ["sk-reporting", "sk-recon"], hr: ["sk-people"],
  it: ["sk-systems"],
};

/** The departments an anti-money-laundering refresher is for. */
const AML_DEPT_CODES = ["retail", "corp", "ops", "credit", "compliance"];
const audienceOf = (codes: readonly string[]): string =>
  codes.map((c) => deptLabel(c)).join(", ");

/**
 * P64 courses for a broker. The five shared ones keep their keys
 * (tr-induction, tr-aml, tr-data, tr-fire, tr-lead); the four new ones
 * are the broker's own. Names are getters where a tenant word is used.
 */
const COURSES: readonly TrainingCourse[] = [
  { id: "tr-induction", name: "Company induction",
    mandatory: true, repeatDays: null, provider: "Demo Academy",
    audience: "New joiners, within 30 days" },
  { id: "tr-aml", name: "Anti-money-laundering refresher",
    provider: "Demo Academy", mandatory: true, repeatDays: 365,
    get audience() { return audienceOf(AML_DEPT_CODES); } },
  { id: "tr-data", name: "Client data protection",
    provider: "Demo Academy", mandatory: true, repeatDays: 365,
    audience: "All staff" },
  { id: "tr-fire", name: "Fire safety briefing",
    provider: "Demo Academy", mandatory: true, repeatDays: 365,
    get audience() { return `${hqWord()} staff`; } },
  { id: "tr-lead", name: "Leading a team", provider: "Demo Academy",
    mandatory: false, repeatDays: null, audience: "Grades 7 to 9" },
  { id: "tr-motor", name: "Motor cover basics",
    provider: "Demo Academy", mandatory: false, repeatDays: null,
    get audience() { return deptLabel("retail"); } },
  { id: "tr-medical", name: "Medical plan benefits",
    provider: "Demo Academy", mandatory: false, repeatDays: null,
    get audience() { return deptLabel("corp"); } },
  { id: "tr-claims", name: "Claims handling basics",
    provider: "Demo Academy", mandatory: false, repeatDays: null,
    get audience() { return deptLabel("credit"); } },
  { id: "tr-complaints", name: "Complaint handling",
    provider: "Demo Academy", mandatory: true, repeatDays: 365,
    get audience() { return deptLabel("compliance"); } },
];

/**
 * Broker-only training records, by department code: each row is a
 * course done in a fixed window (the same slot rule as the shipped
 * records). Only the broker's courses appear here.
 */
const PLANS: Readonly<Record<string, TalentPlanRow[]>> = {
  retail: [{ courseId: "tr-motor", from: "2026-06-01", to: "2026-06-19",
    dueDays: 60 }],
  corp: [{ courseId: "tr-medical", from: "2026-06-01", to: "2026-06-19",
    dueDays: 60 }],
  credit: [{ courseId: "tr-claims", from: "2026-06-22", to: "2026-07-10",
    dueDays: 60 }],
  compliance: [{ courseId: "tr-complaints", from: "2026-07-13",
    to: "2026-07-31", dueDays: 60 }],
};

registerContent("broker", "talent.skills", SKILLS);
registerContent("broker", "talent.deptSkills", DEPT_SKILLS);
registerContent("broker", "talent.courses", COURSES);
registerContent("broker", "talent.plans", PLANS);
