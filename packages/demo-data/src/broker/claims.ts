import { fils, mulDiv, type Fils } from "@payroll/engine";
import { seededRng, type Rng } from "../rng";
import { addDays, diffDays } from "./dates";
import { ALL_FACILITIES, tpaForInsurer } from "./reference";
import type {
  BrokerClient, Claim, ClaimFollowUp, ClaimKind, ClaimStatus,
  ClaimStatusEntry, GroupMember, Policy,
} from "./types";
import { BROKER_TODAY } from "./types";
import { aed, aedText, pad, pick, SEED } from "./util";

/** Motor claims, medical reimbursement claims and pre-authorisations. */

export const CLAIM_PLAN: readonly [ClaimKind, number][] = [
  ["motor", 14], ["medical_reimbursement", 10], ["pre_auth", 8]];

const GARAGES = ["Sahab Demo Auto Works", "Dune Demo Body Shop",
  "Wadi Demo Garage", "Marsa Demo Motors Service"];

const FLOW: Record<ClaimKind, readonly ClaimStatus[][]> = {
  motor: [["reported"], ["reported", "documents_pending"],
    ["reported", "documents_pending", "submitted"],
    ["reported", "documents_pending", "submitted", "in_review"],
    ["reported", "documents_pending", "submitted", "in_review",
      "accepted"],
    ["reported", "documents_pending", "submitted", "in_review",
      "accepted", "settled"],
    ["reported", "documents_pending", "submitted", "in_review",
      "declined"]],
  medical_reimbursement: [["submitted"], ["submitted", "in_review"],
    ["submitted", "documents_pending"],
    ["submitted", "in_review", "accepted", "settled"],
    ["submitted", "in_review", "declined"]],
  pre_auth: [["submitted"], ["submitted", "in_review"],
    ["submitted", "info_requested"],
    ["submitted", "in_review", "authorised"],
    ["submitted", "in_review", "declined"]],
};

const NOTE: Record<ClaimStatus, string> = {
  reported: "Loss reported by the client",
  documents_pending: "Waiting for registration card and licence copy",
  submitted: "Sent to the insurer",
  in_review: "Insurer is reviewing",
  accepted: "Insurer accepted the claim",
  settled: "Payment sent to the client",
  declined: "Insurer declined; reason shared with the client",
  closed: "Closed",
  authorised: "Pre-authorisation given by the administrator",
  info_requested: "Administrator asked for a doctor's report",
};

export interface ClaimInput {
  clients: readonly BrokerClient[];
  policies: readonly Policy[];
  members: readonly GroupMember[];
}

export function buildClaims(inp: ClaimInput): Claim[] {
  const rng = seededRng(SEED.claims);
  const byId = new Map(inp.clients.map((c) => [c.id, c]));
  const live = inp.policies.filter((p) => p.status === "live"
    && diffDays(p.start, BROKER_TODAY) >= 10);
  const motor = rng.shuffle(live.filter((p) => p.kind.startsWith("motor")));
  const medical = rng.shuffle(live.filter((p) =>
    p.kind.startsWith("medical")));
  const out: Claim[] = [];
  const used = { motor: 0, medical: 0 };

  for (const [kind, count] of CLAIM_PLAN) {
    for (let i = 0; i < count; i++) {
      const p = kind === "motor" ? motor[used.motor++ % motor.length]!
        : medical[used.medical++ % medical.length]!;
      out.push(makeClaim(out.length + 1, kind, p, rng, byId, inp.members));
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

function makeClaim(n: number, kind: ClaimKind, p: Policy, rng: Rng,
  byId: Map<string, BrokerClient>, members: readonly GroupMember[])
  : Claim {
  const span = diffDays(p.start, BROKER_TODAY);
  const incident = addDays(p.start, rng.int(5, Math.max(6, span - 1)));
  const late = addDays(incident, rng.int(0, 3));
  const filed = late > BROKER_TODAY ? BROKER_TODAY : late;
  const path = pick(rng, FLOW[kind]);
  const claimed: Fils = kind === "motor" ? aed(rng.int(15, 450) * 100)
    : kind === "pre_auth" ? aed(rng.int(20, 600) * 100)
      : aed(rng.int(15, 600) * 10);
  const last = path[path.length - 1]!;
  const settled = last === "settled" || last === "authorised"
    ? mulDiv(claimed, BigInt(rng.int(85, 100)), 100n, "HALF_UP")
    : undefined;
  let day = filed;
  const history: ClaimStatusEntry[] = path.map((status, i) => {
    if (i > 0) {
      const next = addDays(day, rng.int(1, 5));
      day = next > BROKER_TODAY ? BROKER_TODAY : next;
    }
    return { status, at: `${day}T${pad(9 + (i % 8), 2)}:${pad(
      rng.int(0, 59), 2)}`, by: p.handler, note: NOTE[status] };
  });
  const open = !["settled", "declined", "authorised", "closed"]
    .includes(last);
  const followUps: ClaimFollowUp[] = [];
  const fu = (k: number, due: string, done: boolean, note: string): void => {
    followUps.push({ id: `fu-${pad(n, 3)}-${k}`, dueOn: due,
      ...(done ? { doneOn: due } : {}), owner: p.handler, note });
  };
  fu(1, addDays(filed, 2) > BROKER_TODAY ? BROKER_TODAY
    : addDays(filed, 2), true, "Confirm documents received");
  if (open) {
    // Some open claims have an overdue follow-up, some a future one.
    const due = rng.int(0, 2) === 0 ? addDays(BROKER_TODAY, -rng.int(1, 6))
      : addDays(BROKER_TODAY, rng.int(1, 7));
    fu(2, due, false, kind === "pre_auth"
      ? "Chase the administrator for an answer"
      : "Update the client on the insurer's reply");
  }
  const summary = kind === "motor"
    ? `${pick(rng, ["Rear-end collision", "Parking scrape",
      "Windscreen damage", "Side impact at a junction"])}; claimed ${
      aedText(claimed)}`
    : kind === "pre_auth" ? `${pick(rng, ["Day surgery", "MRI scan",
      "Physiotherapy course", "Specialist consultation"])}; estimate ${
      aedText(claimed)}`
      : `${pick(rng, ["Outpatient visit", "Pharmacy bill",
        "Dental treatment", "Lab tests"])}; claimed ${aedText(claimed)}`;
  const facility = kind !== "motor" ? pick(rng, ALL_FACILITIES) : undefined;
  return { id: `clm-${pad(n, 3)}`, claimNo: `CLM-2026-${pad(n, 4)}`, kind,
    policyId: p.id, clientId: p.clientId,
    claimantName: claimant(p, rng, byId, members), insurerId: p.insurerId,
    ...(kind !== "motor" ? { tpaId: tpaForInsurer(p.insurerId),
      facilityId: facility!.id } : { garage: pick(rng, GARAGES) }),
    incidentOn: incident, filedOn: filed, claimedFils: claimed,
    ...(settled ? { settledFils: fils(settled) } : {}), status: last,
    history, followUps, handler: p.handler, summary };
}
