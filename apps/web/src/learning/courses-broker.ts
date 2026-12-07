import type { Course, Path } from "./types";

/**
 * The broker's course catalogue (broker edition, DB4). The bank's
 * catalogue in courses.ts stays exactly as it is; the learning module
 * reads this one only when the broker workforce is active. Course ids
 * the bank also uses keep their meaning (the talent records map onto
 * them); the broker's own courses are new ids. Fictional names only,
 * no certification or regulator claims. Arabic is parked by the owner,
 * so each Arabic field repeats the English.
 */
const ACADEMY = "Demo Academy";

/** Written in English in both fields until the Arabic review. */
const both = (en: string): { en: string; ar: string } => ({ en, ar: en });

const c = (id: string, en: string, cat: string, minutes: number,
  mandatory: boolean, validityMonths: number | null,
  passMark: number | null): Course => ({ id, title: both(en),
  category: both(cat), minutes, mandatory, validityMonths,
  provider: ACADEMY, passMark });

/** The broker's catalogue: fifteen fictional courses (no cost). */
export const BROKER_COURSES: readonly Course[] = [
  c("c-induction", "Company induction", "Orientation", 90, true, null,
    null),
  c("c-aml", "Anti-money-laundering refresher", "Risk and conduct", 75, true,
    12, 80),
  c("c-data", "Client data protection", "Risk and conduct", 45, true, 12, 80),
  c("c-fire", "Fire safety briefing", "Health and safety", 40, true, 12,
    null),
  c("c-conduct", "Code of conduct", "Risk and conduct", 30, true, 24, 80),
  c("c-cyber", "Cyber awareness", "Technology and security", 35, true, 12,
    75),
  c("c-sanctions", "Sanctions screening essentials", "Risk and conduct", 60,
    true, 12, 80),
  c("c-lead", "Leading a team", "Leadership", 240, false, null, null),
  c("c-firstaid", "First aid basics", "Health and safety", 480, false, 36,
    null),
  c("c-service", "Client service excellence", "Client service", 120,
    false, null, 70),
  c("c-sheets", "Spreadsheet skills", "Digital skills", 150, false, null,
    70),
  c("c-claims", "Claims handling basics", "Claims", 180, false, 24, 75),
  c("c-motor", "Motor cover basics", "Products", 120, false, 24, 75),
  c("c-medical", "Medical plan benefits", "Products", 120, false, 24, 75),
  c("c-complaints", "Complaint handling", "Risk and conduct", 60, true, 12, 80),
];

/** The broker's paths: ordered sets of the courses above. */
export const BROKER_PATHS: readonly Path[] = [
  { id: "p-joiner", title: both("New joiner path"),
    about: both("What every new colleague takes in the first weeks."),
    courseIds: ["c-induction", "c-conduct", "c-data", "c-cyber",
      "c-fire"] },
  { id: "p-compliance", title: both("Risk and conduct essentials"),
    about: both("The yearly risk and conduct courses, in the order to take " +
      "them."),
    courseIds: ["c-data", "c-aml", "c-complaints", "c-conduct"] },
  { id: "p-products", title: both("Products and claims"),
    about: both("The cover we place, and how a claim is handled."),
    courseIds: ["c-motor", "c-medical", "c-claims", "c-complaints"] },
  { id: "p-leader", title: both("Becoming a team leader"),
    about: both("For people about to lead others."),
    courseIds: ["c-lead", "c-service", "c-firstaid"] },
];
