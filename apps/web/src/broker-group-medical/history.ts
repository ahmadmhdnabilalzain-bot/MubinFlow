import { fils } from "@payroll/engine";
import { vatOf } from "./endorse";
import { liveEndorsements } from "./census";
import { book, type BrokerBook } from "./source";
import type {
  BrokerGmSlice, GmEndorsement, GmKind, GmStatus,
} from "./state";

/**
 * The endorsement history of a company's group policy: the ones the
 * data set holds (with the insurer's status) and the ones raised in
 * this session (status "recorded here"), newest effective date first.
 */
export interface HistoryRow extends Omit<GmEndorsement, "by" | "role" |
  "on" | "undone" | "trail"> {
  source: "data" | "session";
  by?: string;
  undone: boolean;
}

/** The data set's insurer status in the shared vocabulary. */
const OF_DATA: Record<string, GmStatus> = { requested: "requested",
  sent_to_insurer: "sent-to-insurer", issued: "applied" };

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
        status: OF_DATA[e.status] ?? "requested",
        undone: false };
    });
  const mine: HistoryRow[] = s.gmEndorsements
    .filter((e) => e.companyId === companyId)
    .map((e) => ({ source: "session" as const, ...e }));
  return [...mine, ...old].sort((a, c) =>
    c.effectiveOn.localeCompare(a.effectiveOn) || a.id.localeCompare(c.id));
}

export const openCount = (s: BrokerGmSlice, companyId: string): number =>
  liveEndorsements(s, companyId).length;
