import { fakeEmiratesId } from "../fake-ids";
import { seededRng } from "../rng";
import {
  around, COMPANY_SEEDS, FIRST_F, FIRST_M, LAST, visaExpiry,
} from "./clients";
import { addDays, addYears, ageOn } from "./dates";
import type { PersonNames } from "./names";
import { ageBandOf, medicalPremium } from "./rating-calc";
import type { GroupMember, MedicalPlan } from "./types";
import { BROKER_TODAY } from "./types";
import { pad, pick, pickWeighted, SEED } from "./util";

/** The six companies with group medical, and how each is placed. */
export interface GroupPlan {
  companyId: string;
  policyId: string;
  insurerId: string;
  planId: string;
  employees: number;
  /** Days from the demo today to the policy's last day of cover. */
  endOffsetDays: number;
}

export const GROUP_PLANS: readonly GroupPlan[] = [
  { companyId: "cli-001", policyId: "pol-gm-01", insurerId: "ins-najma",
    planId: "plan-najma-enhanced", employees: 42, endOffsetDays: 45 },
  { companyId: "cli-002", policyId: "pol-gm-02", insurerId: "ins-wahat",
    planId: "plan-wahat-enhanced", employees: 36, endOffsetDays: 30 },
  { companyId: "cli-003", policyId: "pol-gm-03", insurerId: "ins-sadaf",
    planId: "plan-sadaf-enhanced", employees: 28, endOffsetDays: 15 },
  { companyId: "cli-004", policyId: "pol-gm-04", insurerId: "ins-hayat",
    planId: "plan-hayat-basic", employees: 24, endOffsetDays: 75 },
  { companyId: "cli-005", policyId: "pol-gm-05", insurerId: "ins-ofuq",
    planId: "plan-ofuq-premier", employees: 20, endOffsetDays: 200 },
  { companyId: "cli-006", policyId: "pol-gm-06", insurerId: "ins-najma",
    planId: "plan-najma-premier", employees: 18, endOffsetDays: 120 },
];

/** First day of cover of a group policy year. */
export const groupStart = (g: GroupPlan): string =>
  addDays(addYears(addDays(BROKER_TODAY, g.endOffsetDays), -1), 1);

const OCT_START = "2026-10-01";

/** `names` is the book's shared name registry (see names.ts). */
export function buildMembers(plans: readonly MedicalPlan[],
  names: PersonNames): GroupMember[] {
  const rng = seededRng(SEED.members);
  const out: GroupMember[] = [];
  const claim = (given: string, surname: string, female: boolean): string =>
    names.claim(given, surname, female ? "female" : "male").name;
  let eidN = 5000;
  GROUP_PLANS.forEach((g, gi) => {
    const plan = plans.find((p) => p.id === g.planId)!;
    const start = groupStart(g);
    const emirate = COMPANY_SEEDS[gi]!.emirate;
    const joiners = new Set(rng.shuffle(
      Array.from({ length: g.employees }, (_, i) => i)).slice(0, 1 + gi % 2));
    const leavers = new Set(rng.shuffle(
      Array.from({ length: g.employees }, (_, i) => i))
      .filter((i) => !joiners.has(i)).slice(0, gi % 3 === 0 ? 2 : 1));
    const make = (name: string, relation: GroupMember["relation"],
      female: boolean, birthYear: number, join: string,
      emp?: GroupMember, leftOn?: string, kidDob?: string): GroupMember => {
      const dob = kidDob ?? `${birthYear}-${pad(rng.int(1, 12), 2)}-${
        pad(rng.int(1, 28), 2)}`;
      const eid = fakeEmiratesId(birthYear, ++eidN);
      const age = ageOn(dob, join > BROKER_TODAY ? BROKER_TODAY : join);
      const movement = leftOn ? "leaver" as const
        : join >= OCT_START ? "joiner" as const : undefined;
      const m: GroupMember = { id: `mem-${pad(out.length + 1, 3)}`,
        companyId: g.companyId, policyId: g.policyId, name, relation,
        ...(emp ? { dependantOfId: emp.id } : {}),
        gender: female ? "female" : "male", dob, ageBand: ageBandOf(age),
        emiratesId: eid.value, emiratesIdMasked: eid.masked,
        emiratesIdExpiry: around(rng, BROKER_TODAY, 30, 1200),
        visaExpiry: emp ? emp.visaExpiry : visaExpiry(rng), emirate,
        joinedOn: join, ...(leftOn ? { leftOn } : {}),
        ...(movement ? { movement } : {}),
        annualPremiumFils: medicalPremium(plan, ageOn(dob, BROKER_TODAY)) };
      out.push(m);
      return m;
    };
    for (let e = 0; e < g.employees; e++) {
      const female = rng.int(1, 100) <= 38;
      const last = pick(rng, LAST);
      const year = rng.int(1968, 2003);
      const join = joiners.has(e) ? addDays(OCT_START, rng.int(0, 23))
        : start;
      const left = leavers.has(e) ? addDays(OCT_START, rng.int(4, 24))
        : undefined;
      const emp = make(claim(pick(rng, female ? FIRST_F : FIRST_M), last,
        female), "employee", female, year, join, undefined, left);
      if (rng.int(1, 100) <= 24) {
        make(claim(pick(rng, female ? FIRST_M : FIRST_F), last, !female),
          "spouse", !female, year + rng.int(-4, 5), join, emp, left);
      }
      const kids = pickWeighted(rng,
        [[0, 64], [1, 21], [2, 12], [3, 3]] as const);
      for (let k = 0; k < kids; k++) {
        const kf = rng.int(0, 1) === 1;
        make(claim(pick(rng, kf ? FIRST_F : FIRST_M), last, kf), "child",
          kf, rng.int(2006, 2024), join, emp, left);
      }
    }
    // A newborn added this month to a long-serving employee.
    if (gi === 0 || gi === 3) {
      const parent = out.find((m) => m.policyId === g.policyId
        && m.relation === "employee" && !m.movement)!;
      make(claim("Baby", parent.name.split(" ")[1]!, gi === 0), "child",
        gi === 0, 2026, addDays(OCT_START, 12 + gi), parent, undefined,
        addDays(OCT_START, 12 + gi));
    }
  });
  return out;
}
