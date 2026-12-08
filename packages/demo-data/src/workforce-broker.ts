import { HQ, KHALIDIYA, AL_AIN, type StaffSeed } from "./roster-data";
import type { CaseTag, DeptCode, Gender } from "./types";
import type { WorkforceSeed } from "./workforce";

/**
 * The insurance broker workforce (broker edition, F0a): the same 31
 * seats as the default workforce, slot for slot (see workforce.ts),
 * with a broker's own people, titles, departments, offices and pay
 * bands. A broker places motor and medical cover with insurers and
 * earns commission; it does not carry the risk, so the department and
 * job words are about selling, servicing and claims follow-up, never
 * about underwriting. The keys stay where they are (gm is the
 * principal broker, `branch-manager` is the sales team manager, and so
 * on); only the words on them are the broker's.
 * FICTIONAL: names are common first and family names put together for
 * the demo; any match with a real person is chance. No Arabic names are
 * written (Arabic stays off until a native review).
 */
const p = (name: string, g: "f" | "m", nationality: string,
  birthYear: number, dept: DeptCode, job: string, grade: number,
  location: string, tag?: CaseTag): StaffSeed => ({ name, nameAr: null,
  nationality, birthYear, dept, job, grade, location,
  gender: (g === "f" ? "female" : "male") satisfies Gender,
  ...(tag === undefined ? {} : { tag }) });

const STAFF: readonly StaffSeed[] = [
  p("Yousef Al Hammadi", "m", "AE", 1973, "exec", "general-manager", 10,
    HQ),
  p("Lina Barakat", "f", "JO", 1992, "exec", "executive-assistant", 3,
    HQ),
  p("Noura Al Kaabi", "f", "AE", 1985, "retail", "branch-manager", 7,
    KHALIDIYA),
  p("Rashid Al Dhanhani", "m", "AE", 1986, "retail", "branch-manager", 7,
    AL_AIN),
  p("Grace Mendoza", "f", "PH", 1991, "retail",
    "customer-service-officer", 3, KHALIDIYA, "unpaid-leave"),
  p("Khawla Al Mazrouei", "f", "AE", 1996, "retail",
    "customer-service-officer", 3, AL_AIN),
  p("Nadia Siddiqui", "f", "PK", 1993, "retail", "teller", 2, KHALIDIYA,
    "loan-over-cap"),
  p("Saeed Al Ketbi", "m", "AE", 1998, "retail", "teller", 2,
    KHALIDIYA),
  p("Divya Nair", "f", "IN", 1997, "retail", "teller", 1, AL_AIN,
    "probation"),
  p("Mouza Al Dhaheri", "f", "AE", 2001, "retail", "teller", 1, AL_AIN),
  p("Hamdan Al Suwaidi", "m", "AE", 1980, "corp", "head-of-corporate", 9,
    HQ),
  p("Karim Mansour", "m", "EG", 1984, "corp", "relationship-manager", 7,
    HQ, "back-pay"),
  p("Fatima Al Zaabi", "f", "AE", 1990, "corp",
    "relationship-manager", 7, HQ),
  p("Daniel Whitfield", "m", "GB", 1982, "corp", "relationship-manager",
    7, HQ, "leaver"),
  p("Sheikha Al Nuaimi", "f", "AE", 1994, "corp",
    "relationship-officer", 5, HQ),
  p("Vikram Menon", "m", "IN", 1981, "ops", "operations-manager", 7,
    HQ),
  p("Jerome Castillo", "m", "PH", 1989, "ops", "payments-officer", 3, HQ,
    "overtime"),
  p("Rakib Uddin", "m", "BD", 1991, "ops", "payments-officer", 3, HQ),
  p("Aisha Al Muhairi", "f", "AE", 1997, "ops", "operations-officer", 3,
    HQ),
  p("Nuwan Perera", "m", "LK", 1987, "ops", "archive-clerk", 1, HQ),
  p("Carla Haddad", "f", "LB", 1986, "credit", "credit-risk-manager", 8,
    HQ),
  p("Ahmed Al Shamsi", "m", "AE", 1992, "credit", "credit-analyst", 5,
    HQ),
  p("Pooja Sharma", "f", "IN", 1993, "credit", "credit-analyst", 5, HQ,
    "missing-iban"),
  p("Latifa Al Ali", "f", "AE", 1989, "compliance",
    "compliance-officer", 6, HQ),
  p("Tarek Abdelrahman", "m", "EG", 1991, "compliance", "aml-analyst", 5,
    HQ),
  p("George Haddad", "m", "LB", 1983, "fin", "finance-manager", 8, HQ),
  p("Khalfan Al Ghfeli", "m", "AE", 1994, "fin", "accountant", 4, HQ,
    "iban-typo"),
  p("Maryam Al Qassimi", "f", "AE", 1986, "hr", "hr-manager", 8, HQ),
  p("Beatrice Wanjiru", "f", "KE", 1994, "hr", "hr-officer", 4, HQ),
  p("Anand Pillai", "m", "IN", 1984, "it", "it-manager", 8, HQ,
    "night-overtime"),
  p("Olivia Preston", "f", "GB", 1993, "it", "systems-engineer", 5, HQ),
];

const AED = (n: number): bigint => BigInt(n) * 100n;
const table = (...v: number[]): Record<number, bigint> =>
  Object.fromEntries(v.map((n, i) => [i + 1, AED(n)]));

export const BROKER: WorkforceSeed = {
  id: "broker",
  companyId: "co-demo-broker",
  staff: STAFF,
  gradeBasic: table(4500, 6000, 8000, 11000, 15000, 20000, 27000, 36000,
    48000, 65000),
  gradeTransport: table(700, 900, 1100, 1300, 1600, 2100, 2600, 3100,
    3600, 4200),
  labels: {
    "dept.retail": "Motor sales",
    "dept.corp": "Medical accounts",
    "dept.ops": "Operations",
    "dept.credit": "Claims",
    "location.br-khalidiya": "Abu Dhabi office",
    "location.br-al-ain": "Dubai sales office",
    "job.general-manager": "Principal broker",
    "job.branch-manager": "Office manager",
    "job.operations-manager": "Sales team manager",
    "job.customer-service-officer": "Client service officer",
    "job.teller": "Motor producer",
    "job.head-of-corporate": "Head of medical accounts",
    "job.relationship-manager": "Senior medical account handler",
    "job.relationship-officer": "Medical account handler",
    "job.payments-officer": "Premium collections officer",
    "job.operations-officer": "Policy servicing officer",
    "job.archive-clerk": "Records clerk",
    "job.credit-risk-manager": "Claims manager",
    "job.credit-analyst": "Claims officer",
    "job.aml-analyst": "Client checks analyst",
  },
  terms: { coreSystem: "a broking system",
    coreUpgrade: "Broking system upgrade", client: "client",
    office: "office" },
  placeHq: true,
};
