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
  /** The age band the premium was priced at: the plan's band table read
   * at the age the member had on `pricedOn`. */
  ageBand: AgeBand;
  /** The day the age was read for pricing (today for the data set's
   * members, the joining day for one added in this session). */
  pricedOn: string;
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
  ageBand: ageBandOf(ageOn(m.dob, today)), pricedOn: today,
  emiratesIdMasked: m.emiratesIdMasked,
  emiratesIdExpiry: m.emiratesIdExpiry, visaExpiry: m.visaExpiry,
  emirate: m.emirate, joinedOn: m.joinedOn, leftOn: m.leftOn ?? null,
  annualPremiumFils: m.annualPremiumFils, changed: null });

const fromAdded = (m: GmAdded, today: string): CensusRow => ({
  id: m.id, name: m.name, relation: m.relation,
  ...(m.dependantOfId ? { dependantOfId: m.dependantOfId } : {}),
  gender: m.gender, dob: m.dob, age: ageOn(m.dob, today),
  ageBand: ageBandOf(ageOn(m.dob, m.joinedOn)), pricedOn: m.joinedOn,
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

/** Live endorsements of this session still waiting on a step (not yet
 * applied): their members count in the census as requested. */
export const pendingOf = (s: Pick<BrokerGmSlice, "gmEndorsements">,
  companyId: string): number => liveEndorsements(s, companyId)
  .filter((e) => e.status !== "applied").length;

/**
 * The slice with only the applied changes left: a request that still
 * waits on the insurer or the back office does not change cover. Read
 * it with `censusOf` for the cover as it stands, apart from requests.
 */
export function appliedOnly(s: BrokerGmSlice): BrokerGmSlice {
  const done = s.gmEndorsements.filter((e) => !e.undone &&
    e.status === "applied");
  const ids = new Set(done.map((e) => e.subjectId));
  return { ...s, gmEndorsements: done,
    gmAdded: s.gmAdded.filter((m) => ids.has(m.id)) };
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
