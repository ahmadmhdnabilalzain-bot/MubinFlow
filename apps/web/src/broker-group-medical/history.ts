import { fils } from "@payroll/engine";
import { vatOf } from "./endorse";
import { book, type BrokerBook } from "./source";
import type {
  BrokerGmSlice, GmEndorsement, GmKind,
} from "./state";

/**
 * The endorsement history of a company's group policy: the ones the
 * data set holds (with the insurer's status) and the ones raised in
 * this session (status as on the trail), newest effective date first.
 */
export interface HistoryRow extends Omit<GmEndorsement, "by" | "role" |
  "on" | "undone" | "trail"> {
  source: "data" | "session";
  /** The demo's day a session change was asked for (not its effective
   * day, which may fall in a later month). */
  raisedOn?: string;
  by?: string;
  undone: boolean;
}


const KINDS: readonly GmKind[] = ["addition", "newborn", "deletion"];

export function historyOf(companyId: string, s: BrokerGmSlice,
  b: BrokerBook = book()): HistoryRow[] {
  const policy = b.policies.find((p) => p.clientId === companyId &&
    p.kind === "medical_group");
  if (policy === undefined) return [];
  const old: HistoryRow[] = b.endorsements.filter((e) =>
    e.policyId === policy.id && KINDS.includes(e.kind as GmKind))
    .map((e) => {
      // The data's own pro-rata is the figure on record; VAT and the
      // total are worked from it with the same helper as a new one.
      const vat = vatOf(e.proRataFils);
      return { source: "data" as const, id: e.id, companyId,
        policyId: policy.id, kind: e.kind as GmKind,
        effectiveOn: e.effectiveOn, subjectId: e.subjectId,
        subjectName: e.description.split(": ").slice(1).join(": ") ||
          e.description, annualFils: e.annualDeltaFils,
        daysRemaining: e.daysRemaining, termDays: e.termDays,
        proRataFils: e.proRataFils, vatFils: vat,
        totalFils: fils(e.proRataFils + vat),
        status: e.status,
        undone: false };
    });
  const mine: HistoryRow[] = s.gmEndorsements
    .filter((e) => e.companyId === companyId)
    .map((e) => ({ source: "session" as const, raisedOn: e.on, ...e }));
  return [...mine, ...old].sort((a, c) =>
    c.effectiveOn.localeCompare(a.effectiveOn) || a.id.localeCompare(c.id));
}

/**
 * Endorsements of the demo clock's current month (data set and this
 * session, undone ones left out): those that take effect this month,
 * and those asked for this month, a company's request included, even
 * when it starts in a later month.
 */
export function changesThisMonth(s: BrokerGmSlice, companyId: string,
  today: string, b: BrokerBook = book()): number {
  const month = today.slice(0, 7);
  return historyOf(companyId, s, b).filter((r) => !r.undone &&
    (r.effectiveOn.slice(0, 7) === month ||
      r.raisedOn?.slice(0, 7) === month)).length;
}
