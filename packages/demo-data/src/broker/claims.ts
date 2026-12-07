import { fils, mulDiv, type Fils } from "@payroll/engine";
import { seededRng, type Rng } from "../rng";
import { addDays, diffDays } from "./dates";
import { ALL_FACILITIES, tpaForInsurer } from "./reference";
import type {
  BrokerClient, Claim, ClaimFollowUp, ClaimStatusEntry, GroupMember,
  MedicalClaimState, Policy,
} from "./types";
import { BROKER_TODAY, IN_FORCE } from "./types";
import { aed, aedText, pad, pick, SEED } from "./util";

/** Medical reimbursement claims and pre-authorisations (W6). Motor
 * claims are built in `motor-claims.ts`. */

export const MEDICAL_CLAIM_PLAN: readonly
  ["medical_reimbursement" | "pre_auth", number][] = [
  ["medical_reimbursement", 10], ["pre_auth", 8]];

const FLOW: Record<"medical_reimbursement" | "pre_auth",
  readonly MedicalClaimState[][]> = {
  medical_reimbursement: [["submitted"], ["submitted", "received"],
    ["submitted", "received", "sent-to-tpa"],
    ["submitted", "received", "sent-to-tpa", "tpa-reviewing"],
    ["submitted", "received", "sent-to-tpa", "tpa-reviewing",
      "more-information-needed"],
    ["submitted", "received", "sent-to-tpa", "tpa-reviewing", "accepted",
      "paid"],
    ["submitted", "received", "sent-to-tpa", "tpa-reviewing",
      "declined"]],
  pre_auth: [["submitted", "received", "sent-to-tpa", "tpa-reviewing"],
    ["submitted", "received", "sent-to-tpa", "tpa-reviewing",
      "more-information-needed"],
    ["submitted", "received", "sent-to-tpa", "tpa-reviewing",
      "authorised"],
    ["submitted", "received", "sent-to-tpa", "tpa-reviewing",
      "declined"],
    ["submitted", "received", "sent-to-tpa", "tpa-reviewing",
      "authorised", "closed"]],
};

const NOTE: Record<MedicalClaimState, string> = {
  submitted: "Submitted by the client or the handler",
  received: "Handler assigned and checking the papers",
  "sent-to-tpa": "Sent to the health administrator",
  "tpa-reviewing": "The health administrator is reviewing",
  accepted: "The health administrator accepted the claim",
  declined: "Declined; the reason is shared with the client",
  "more-information-needed": "A doctor's report was asked for",
  paid: "Payment sent to the client",
  authorised: "Pre-authorisation given by the health administrator",
  closed: "Closed",
};

const TPA_STEPS: readonly MedicalClaimState[] = ["tpa-reviewing",
  "accepted", "declined", "more-information-needed", "authorised"];

/** An open claim's last step is no older than this many days. */
const MAX_IDLE_DAYS = 14;

export interface ClaimInput {
  clients: readonly BrokerClient[];
  policies: readonly Policy[];
  members: readonly GroupMember[];
  /** Numbering continues after the motor claims. */
  firstNumber: number;
}

export function buildClaims(inp: ClaimInput): Claim[] {
  const rng = seededRng(SEED.claims + 1);
  const byId = new Map(inp.clients.map((c) => [c.id, c]));
  const medical = rng.shuffle(inp.policies.filter((p) =>
    IN_FORCE.includes(p.status) && p.kind.startsWith("medical")
    && diffDays(p.start, BROKER_TODAY) >= 10));
  const out: Claim[] = [];
  let used = 0;
  for (const [kind, count] of MEDICAL_CLAIM_PLAN) {
    for (let i = 0; i < count; i++) {
      const p = medical[used++ % medical.length]!;
      out.push(makeClaim(inp.firstNumber + out.length, kind, p, rng,
        byId, inp.members));
    }
  }
  return out;
}

function claimant(p: Policy, rng: Rng, byId: Map<string, BrokerClient>,
  members: readonly GroupMember[]): string {
  if (p.kind === "medical_group") {
    return pick(rng, members.filter((m) => m.policyId === p.id)).name;
  }
  if (p.coveredClientIds.length) {
    return byId.get(pick(rng, p.coveredClientIds))!.name;
  }
  return byId.get(p.clientId)!.name;
}

function makeClaim(n: number, kind: "medical_reimbursement" | "pre_auth",
  p: Policy, rng: Rng, byId: Map<string, BrokerClient>,
  members: readonly GroupMember[]): Claim {
  const span = diffDays(p.start, BROKER_TODAY);
  const incident = addDays(p.start, rng.int(5, Math.max(6, span - 1)));
  const late = addDays(incident, rng.int(0, 3));
  const filed = late > BROKER_TODAY ? BROKER_TODAY : late;
  const path = pick(rng, FLOW[kind]);
  const claimed: Fils = kind === "pre_auth" ? aed(rng.int(20, 600) * 100)
    : aed(rng.int(15, 600) * 10);
  const last = path[path.length - 1]!;
  const settled = last === "paid" || last === "authorised"
    || (last === "closed")
    ? mulDiv(claimed, BigInt(rng.int(85, 100)), 100n, "HALF_UP")
    : undefined;
  let day = filed;
  const drawn: ClaimStatusEntry[] = path.map((status, i) => {
    if (i > 0) {
      const next = addDays(day, rng.int(1, 5));
      day = next > BROKER_TODAY ? BROKER_TODAY : next;
    }
    // Steps on today are held before the demo clock (BROKER_NOW, 10:00).
    const hour = day >= BROKER_TODAY ? 8 + (i % 2) : 9 + (i % 8);
    return { status, at: `${day}T${pad(hour, 2)}:${pad(
      rng.int(0, 59), 2)}`,
      by: TPA_STEPS.includes(status) ? "tpa" : p.handler,
      note: NOTE[status] };
  });
  // Steps stay in order: the stamps are sorted, the statuses are kept.
  const stampsInOrder = drawn.map((e) => e.at).sort();
  const history: ClaimStatusEntry[] = drawn.map((e, i) => ({
    ...e, at: stampsInOrder[i]! }));
  const open = !["paid", "declined", "authorised", "closed"]
    .includes(last);
  // An open claim's last step is at most two weeks old, so a follow-up
  // target reads in days, not months: the whole path moves together.
  const lastDay = history[history.length - 1]!.at.slice(0, 10);
  const shift = open && diffDays(lastDay, BROKER_TODAY) > MAX_IDLE_DAYS
    ? diffDays(lastDay, BROKER_TODAY) - (5 + (n % 10)) : 0;
  const moved = (iso: string): string => shift === 0 ? iso
    : `${addDays(iso.slice(0, 10), shift)}${iso.slice(10)}`;
  const followUps: ClaimFollowUp[] = [];
  const fu = (k: number, due: string, done: boolean, note: string): void => {
    followUps.push({ id: `fu-${pad(n, 3)}-${k}`, dueOn: due,
      ...(done ? { doneOn: due } : {}), owner: p.handler, note });
  };
  const first = addDays(filed, 2);
  fu(1, first > BROKER_TODAY ? BROKER_TODAY : first, true,
    "Confirm documents received");
  if (open) {
    const due = rng.int(0, 2) === 0 ? addDays(BROKER_TODAY, -rng.int(1, 6))
      : addDays(BROKER_TODAY, rng.int(1, 7));
    fu(2, due, false, kind === "pre_auth"
      ? "Chase the administrator for an answer"
      : "Update the client on the administrator's reply");
  }
  const summary = kind === "pre_auth"
    ? `${pick(rng, ["Day surgery", "MRI scan", "Physiotherapy course",
      "Specialist consultation"])}; estimate ${aedText(claimed)}`
    : `${pick(rng, ["Outpatient visit", "Pharmacy bill",
      "Dental treatment", "Lab tests"])}; claimed ${aedText(claimed)}`;
  const facility = pick(rng, ALL_FACILITIES);
  return { id: `clm-${pad(n, 3)}`, claimNo: `CLM-2026-${pad(n, 4)}`, kind,
    policyId: p.id, clientId: p.clientId,
    claimantName: claimant(p, rng, byId, members), insurerId: p.insurerId,
    tpaId: tpaForInsurer(p.insurerId), facilityId: facility.id,
    incidentOn: moved(incident), filedOn: moved(filed),
    claimedFils: claimed,
    ...(settled ? { settledFils: fils(settled) } : {}), status: last,
    history: history.map((e) => ({ ...e, at: moved(e.at) })),
    followUps: followUps.map((f) => f.doneOn === undefined ? f
      : { ...f, dueOn: moved(f.dueOn), doneOn: moved(f.doneOn) }),
    handler: p.handler, summary };
}
