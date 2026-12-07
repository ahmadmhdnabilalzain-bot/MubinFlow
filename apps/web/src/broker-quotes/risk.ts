import { fils } from "@payroll/engine";
import type {
  AgeBand, MedicalMember, MedicalRisk, MotorRisk, Relation,
} from "../quotebuilder";
import { emirateKey, classOf } from "./adapter";
import type { BrokerBook, BrokerClient, Vehicle } from "./source";

/**
 * Risks from the data set's records (pure; the day is passed in):
 * a vehicle and its owner become a motor risk, a household or a
 * company census becomes a medical risk. The producer edits what comes
 * out; nothing here is a rule, only a starting point.
 */
const part = (iso: string): [number, number, number] =>
  [Number(iso.slice(0, 4)), Number(iso.slice(5, 7)),
    Number(iso.slice(8, 10))];

/** Whole years from `from` to `to` (both "YYYY-MM-DD"). */
export function yearsBetween(from: string, to: string): number {
  const [fy, fm, fd] = part(from);
  const [ty, tm, td] = part(to);
  const n = ty - fy - (tm < fm || (tm === fm && td < fd) ? 1 : 0);
  return Math.max(0, n);
}

export const yearOf = (iso: string): number => part(iso)[0];

/** The builder's age band for an age in whole years. */
export function bandOf(age: number): AgeBand {
  if (age <= 17) return "0-17";
  if (age <= 25) return "18-25";
  if (age <= 35) return "26-35";
  if (age <= 45) return "36-45";
  if (age <= 55) return "46-55";
  if (age <= 64) return "56-64";
  return "65+";
}

/** Years without a claim: since the last motor claim, else (at most
 * five) since the client joined. */
export function yearsNoClaim(book: BrokerBook, clientId: string,
  today: string): number {
  const last = book.claims.filter((c) => c.clientId === clientId &&
    c.kind === "motor").map((c) => c.incidentOn).sort().pop();
  const c = book.clients.find((x) => x.id === clientId);
  if (last !== undefined) return yearsBetween(last, today);
  return Math.min(5, c === undefined ? 0
    : yearsBetween(c.clientSince, today));
}

export function motorRiskOf(v: Vehicle, owner: BrokerClient | undefined,
  book: BrokerBook, today: string): MotorRisk {
  const age = owner?.dob === undefined ? 35
    : Math.max(18, yearsBetween(owner.dob, today));
  return { line: "motor", vehicleClass: classOf(v.class),
    valueFils: v.valueFils, year: v.year, use: v.use, driverAge: age,
    yearsNoClaim: owner === undefined ? 0
      : yearsNoClaim(book, owner.id, today),
    cover: "comprehensive", emirate: emirateKey(owner?.emirate ?? "Dubai") };
}

export interface RiskMember extends MedicalMember {
  /** Who it is, when it comes from a record. */
  label: string;
}

/** The people on a household or company client, as medical members. */
export function membersOf(book: BrokerBook, c: BrokerClient,
  today: string): RiskMember[] {
  if (c.kind === "company") {
    return book.members.filter((m) => m.companyId === c.id &&
      m.leftOn === undefined).map((m) => ({
      ageBand: bandOf(yearsBetween(m.dob, today)),
      relation: (m.relation === "employee" ? "employee" : m.relation) as
        Relation, label: m.name }));
  }
  const ids = new Set<string>([c.id]);
  const h = book.households.find((x) => x.id === c.householdId);
  if (h !== undefined) {
    ids.add(h.headId);
    if (h.spouseId !== undefined) ids.add(h.spouseId);
    h.childIds.forEach((x) => ids.add(x));
  }
  const rel = (x: BrokerClient): Relation => x.relation === "spouse"
    ? "spouse" : x.relation === "child" ? "child"
      : x.relation === "parent" ? "parent" : "self";
  return book.clients.filter((x) => ids.has(x.id)).map((x) => ({
    ageBand: bandOf(x.dob === undefined ? 35 : yearsBetween(x.dob, today)),
    relation: rel(x), label: x.name }));
}

export function medicalRiskOf(c: BrokerClient, members: readonly
  MedicalMember[]): MedicalRisk {
  return { line: "medical", emirate: emirateKey(c.emirate),
    kind: c.kind === "company" ? "group" : "individual",
    members: members.map((m) => ({ ageBand: m.ageBand,
      relation: m.relation })) };
}

/** The simulated scan of a SAMPLE registration card. */
export const SAMPLE_CARD = { plate: "DX A 0000", make: "Sample",
  model: "Card scan", year: 2022, vehicleClass: "suv" as const,
  valueFils: fils(9_500_000n) };
