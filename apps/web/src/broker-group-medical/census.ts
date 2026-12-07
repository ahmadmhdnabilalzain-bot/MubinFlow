import type { Fils } from "@payroll/engine";
import { fils } from "@payroll/engine";
import type { BrokerGmSlice, GmAdded, GmEndorsement } from "./state";
import {
  ageBandOf, ageOn, book, diffDays, type AgeBand, type BrokerBook,
  type Emirate, type GroupMember,
} from "./source";

/**
 * The census of one company: the members the data set holds, with what
 * this demo session changed laid over them (members added, members
 * taken off by a leaver endorsement). Pure: the same book and slice give
 * the same census.
 */
export interface CensusRow {
  id: string;
  name: string;
  relation: "employee" | "spouse" | "child";
  dependantOfId?: string;
  gender: "female" | "male";
  dob: string;
  age: number;
  ageBand: AgeBand;
  emiratesIdMasked: string;
  emiratesIdExpiry: string | null;
  visaExpiry: string;
  emirate: Emirate;
  joinedOn: string;
  leftOn: string | null;
  annualPremiumFils: Fils;
  /** Added or removed by a change made in this session. */
  changed: "added" | "left" | null;
}

const mask = (id: string): string => id.length < 8 ? id
  : `${id.slice(0, 3)}-****-*******-${id.slice(-1)}`;

const fromBook = (m: GroupMember, today: string): CensusRow => ({
  id: m.id, name: m.name, relation: m.relation,
  ...(m.dependantOfId ? { dependantOfId: m.dependantOfId } : {}),
  gender: m.gender, dob: m.dob, age: ageOn(m.dob, today),
  ageBand: m.ageBand, emiratesIdMasked: m.emiratesIdMasked,
  emiratesIdExpiry: m.emiratesIdExpiry, visaExpiry: m.visaExpiry,
  emirate: m.emirate, joinedOn: m.joinedOn, leftOn: m.leftOn ?? null,
  annualPremiumFils: m.annualPremiumFils, changed: null });

const fromAdded = (m: GmAdded, today: string): CensusRow => ({
  id: m.id, name: m.name, relation: m.relation,
  ...(m.dependantOfId ? { dependantOfId: m.dependantOfId } : {}),
  gender: m.gender, dob: m.dob, age: ageOn(m.dob, today),
  ageBand: ageBandOf(ageOn(m.dob, today)),
  emiratesIdMasked: mask(m.emiratesId), emiratesIdExpiry: null,
  visaExpiry: m.visaExpiry, emirate: m.emirate, joinedOn: m.joinedOn,
  leftOn: null, annualPremiumFils: m.annualPremiumFils, changed: "added" });

/** The live endorsements of this session (an undone one counts for
 * nothing). */
export const liveEndorsements = (s: Pick<BrokerGmSlice, "gmEndorsements">,
  companyId?: string): GmEndorsement[] =>
  s.gmEndorsements.filter((e) => !e.undone &&
    (companyId === undefined || e.companyId === companyId));

export function censusOf(companyId: string, s: BrokerGmSlice,
  b: BrokerBook = book()): CensusRow[] {
  const gone = new Map(liveEndorsements(s, companyId)
    .filter((e) => e.kind === "deletion")
    .map((e) => [e.subjectId, e.effectiveOn]));
  const undone = new Set(s.gmEndorsements.filter((e) => e.undone &&
    e.kind !== "deletion").map((e) => e.subjectId));
  const rows = [
    ...b.members.filter((m) => m.companyId === companyId)
      .map((m) => fromBook(m, b.today)),
    ...s.gmAdded.filter((m) => m.companyId === companyId &&
      !undone.has(m.id)).map((m) => fromAdded(m, b.today)),
  ];
  return rows.map((r) => {
    const on = gone.get(r.id);
    return on === undefined ? r : { ...r, leftOn: on, changed: "left" };
  });
}

/** Members in cover today: joined, and not yet left. */
export const inCover = (r: CensusRow, today: string): boolean =>
  r.joinedOn <= today && (r.leftOn === null || r.leftOn > today);

export interface CensusTotals {
  members: number;
  employees: number;
  dependants: number;
  annualFils: Fils;
}

export function totalsOf(rows: readonly CensusRow[], today: string)
  : CensusTotals {
  const live = rows.filter((r) => inCover(r, today));
  return { members: live.length,
    employees: live.filter((r) => r.relation === "employee").length,
    dependants: live.filter((r) => r.relation !== "employee").length,
    annualFils: fils(live.reduce((t, r) => t + r.annualPremiumFils, 0n)) };
}

export const AGE_BANDS: readonly AgeBand[] = ["0-17", "18-30", "31-40",
  "41-50", "51-60", "61+"];

export const byBand = (rows: readonly CensusRow[], today: string)
  : Record<AgeBand, number> => {
  const out: Record<AgeBand, number> = { "0-17": 0, "18-30": 0,
    "31-40": 0, "41-50": 0, "51-60": 0, "61+": 0 };
  for (const r of rows) if (inCover(r, today)) out[r.ageBand] += 1;
  return out;
};

// ---------------------------------------------------------- deadlines

/** Days ahead the deadline list looks. */
export const NEAR_DAYS = 60;

export type DeadlineKind = "cover" | "visa" | "emirates-id";

export interface Deadline {
  memberId: string;
  name: string;
  kind: DeadlineKind;
  on: string;
  days: number;
  emirate: Emirate;
}

/** Members whose cover, visa or Emirates ID ends within `NEAR_DAYS`
 * (or has ended). The cover end is the policy's last day, so it is the
 * same for every member; it is listed once per member so the broker can
 * work through them. Only members in cover are listed. */
export function deadlinesOf(rows: readonly CensusRow[], policyEnd: string,
  today: string, within: number = NEAR_DAYS): Deadline[] {
  const out: Deadline[] = [];
  for (const r of rows) {
    if (!inCover(r, today)) continue;
    const add = (kind: DeadlineKind, on: string | null): void => {
      if (on === null) return;
      const days = diffDays(today, on);
      if (days <= within) out.push({ memberId: r.id, name: r.name, kind,
        on, days, emirate: r.emirate });
    };
    add("cover", policyEnd);
    add("visa", r.visaExpiry);
    add("emirates-id", r.emiratesIdExpiry);
  }
  return out.sort((a, b) => a.days - b.days ||
    a.name.localeCompare(b.name) || a.kind.localeCompare(b.kind));
}
