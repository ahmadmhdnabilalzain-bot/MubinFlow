import { fils, type Fils } from "@payroll/engine";
export { buildBrokerBook } from "@payroll/demo-data/broker/book";
export type { Claim, ClaimKind, ClaimState, MedicalClaimState }
  from "@payroll/demo-data/broker/types";
import type {
  BrokerBook,
  Claim,
  ClaimFollowUp,
  ClaimKind,
  ClaimState,
  ClaimStatusEntry,
  MedicalClaimState,
  StaffSlot,
} from "@payroll/demo-data/broker/types";
import { withSteps, type MedStep } from "./state";

/**
 * Medical claims and pre-authorisation requests (broker edition, W6).
 * Pure: every row is worked out from the broker data set (F0b) and the
 * steps recorded so far (`state.ts`), with no clock and no store. The
 * broker tracks a claim with the third-party administrator (TPA); this
 * product does not pay, grant or decide anything. W14 reads
 * `medicalClaimRows` for its follow-up timers, so keep this file free of
 * screen code.
 */

type ClaimStatus = MedicalClaimState;

/** The two kinds this module owns (motor claims are W13's). */
export const MEDICAL_KINDS: readonly ClaimKind[] =
  ["medical_reimbursement", "pre_auth"];

/** A claim no longer waits on the administrator. */
const CLOSED: readonly ClaimStatus[] =
  ["paid", "declined", "authorised", "closed"];

export type FollowUpState = "done" | "overdue" | "due" | "later";

export interface MedicalFollowUp {
  id: string;
  dueOn: string;
  doneOn: string | undefined;
  owner: StaffSlot;
  note: string;
  state: FollowUpState;
}

export interface MedicalClaimRow {
  id: string;
  claimNo: string;
  kind: ClaimKind;
  status: ClaimStatus;
  open: boolean;
  claimantName: string;
  clientId: string;
  clientName: string;
  insurerName: string;
  tpaName: string;
  facilityName: string;
  filedOn: string;
  /** The timestamp of the newest history entry. */
  lastChangeAt: string;
  claimedFils: Fils;
  settledFils: Fils | undefined;
  handler: StaffSlot;
  summary: string;
  history: readonly ClaimStatusEntry[];
  followUps: readonly MedicalFollowUp[];
  /** Follow-ups not yet done whose due day has passed. */
  overdueCount: number;
}

/** The facility's name, from any hospital network in the data set. */
function facilityNameOf(book: BrokerBook, id: string | undefined): string {
  if (id === undefined) return "";
  for (const net of book.networks) {
    const hit = net.facilities.find((f) => f.id === id);
    if (hit !== undefined) return hit.name;
  }
  return "";
}

/** The state of one follow-up on the day `today` (ISO date). */
export function followUpState(f: ClaimFollowUp, today: string)
  : FollowUpState {
  if (f.doneOn !== undefined) return "done";
  if (f.dueOn < today) return "overdue";
  if (f.dueOn === today) return "due";
  return "later";
}

/** Whether a claim still waits on the administrator. */
export function isOpen(status: ClaimState): boolean {
  return !CLOSED.includes(status as ClaimStatus);
}

function rowOf(book: BrokerBook, today: string, c: Claim)
  : MedicalClaimRow {
  const client = book.clients.find((x) => x.id === c.clientId);
  const insurer = book.insurers.find((x) => x.id === c.insurerId);
  const tpa = book.tpas.find((x) => x.id === c.tpaId);
  const followUps = c.followUps.map((f): MedicalFollowUp => ({
    id: f.id, dueOn: f.dueOn, doneOn: f.doneOn, owner: f.owner,
    note: f.note, state: followUpState(f, today) }));
  const last = c.history[c.history.length - 1];
  return {
    id: c.id,
    claimNo: c.claimNo,
    kind: c.kind,
    status: c.status as ClaimStatus,
    open: isOpen(c.status),
    claimantName: c.claimantName,
    clientId: c.clientId,
    clientName: client?.name ?? "",
    insurerName: insurer?.name ?? "",
    tpaName: tpa?.name ?? "",
    facilityName: facilityNameOf(book, c.facilityId),
    filedOn: c.filedOn,
    lastChangeAt: last?.at ?? c.filedOn,
    claimedFils: c.claimedFils,
    settledFils: c.settledFils,
    handler: c.handler,
    summary: c.summary,
    history: c.history,
    followUps,
    overdueCount: followUps.filter((f) => f.state === "overdue").length,
  };
}

/**
 * Every medical reimbursement claim and pre-authorisation request, newest
 * change first. A claim with no administrator on file is still listed
 * (the name is empty) so no claim disappears from the list.
 */
export function medicalClaimRows(book: BrokerBook,
  extra: readonly Claim[] = [],
  steps: Readonly<Record<string, readonly MedStep[]>> = {})
  : MedicalClaimRow[] {
  const today = book.today;
  return [...book.claims, ...extra]
    .filter((c) => MEDICAL_KINDS.includes(c.kind))
    .map((c) => rowOf(book, today, withSteps(c, steps[c.id])))
    .sort((a, b) => b.lastChangeAt.localeCompare(a.lastChangeAt)
      || a.claimNo.localeCompare(b.claimNo));
}

/** The open medical claims: what W14's follow-up timers watch. */
export function openMedicalClaims(book: BrokerBook): MedicalClaimRow[] {
  return medicalClaimRows(book).filter((r) => r.open);
}

/** Sum of claimed amounts on the given rows, in fils. */
export function claimedTotal(rows: readonly MedicalClaimRow[]): Fils {
  let sum = 0n;
  for (const r of rows) sum += r.claimedFils;
  return fils(sum);
}
