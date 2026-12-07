import { fils } from "@payroll/engine";
import { STAFF_WORD } from "../broker-claim-words";
import {
  BROKER_NOW, EXTRA_GARAGES, samplePoliceReport, type BrokerBook,
  type BrokerClient,
  type Claim, type Garage, type MotorClaimState, type MotorPolicyTerms
  as DataTerms, type PhotoAngle as DataAngle, type PoliceReportFacts,
  type Policy, type Vehicle,
} from "@payroll/demo-data/broker-w13a";
import type {
  DepreciationBand, Milestone, MotorPolicyTerms, PhotoAngle,
} from "../motorclaims";
import { newCase } from "./flow";
import type { McCase, ReportRead } from "./state";

/**
 * Maps the broker data set (F0b) into the narrow shapes the motor
 * claims logic (W13c) takes. Read only: nothing here changes the data
 * set. This is the only file of the module that imports the data
 * package (boundaries test); the rest take these names from here.
 */
export {
  addDays, buildBrokerBook, claimMessages, GARAGE_SLOTS,
} from "@payroll/demo-data/broker-w13a";
/** The demo clock's time of day, "HH:MM". */
export const BROKER_CLOCK = BROKER_NOW.slice(11, 16);

export type { BrokerBook, Claim, Garage, InsurerMessage,
  MotorClaimState, Policy } from "@payroll/demo-data/broker-w13a";

/** The data set's photo angles to the logic's (the sides differ). */
const ANGLE: Record<DataAngle, PhotoAngle> = {
  front: "front", rear: "rear", "left-side": "left", "right-side": "right",
  "damage-close-up": "damage-close-up", odometer: "odometer",
};

/** Where the tracker stands for a claim state of the garage route. */
const MILESTONE: Partial<Record<MotorClaimState, Milestone>> = {
  "surveyor-inspection": "surveyor-inspection",
  "repair-order-issued": "repair-order", "parts-ordered": "parts-ordered",
  "in-repair": "in-repair", "ready-for-collection": "ready-for-collection",
  closed: "ready-for-collection",
};

export const milestoneOf = (s: MotorClaimState): Milestone | null =>
  MILESTONE[s] ?? null;

/** What a person reads for each state (BROKER-STATES.md): a state that
 * waits on someone else never reads as done. */
export const STATE_WORD: Record<MotorClaimState, string> = {
  started: STAFF_WORD.started, submitted: STAFF_WORD.submitted,
  received: STAFF_WORD.received,
  "sent-to-insurer": STAFF_WORD["sent-to-insurer"],
  registered: STAFF_WORD.registered,
  "surveyor-inspection": STAFF_WORD["surveyor-inspection"],
  "repair-order-issued": STAFF_WORD["repair-order-issued"],
  "parts-ordered": STAFF_WORD["parts-ordered"],
  "in-repair": STAFF_WORD["in-repair"],
  "ready-for-collection": STAFF_WORD["ready-for-collection"],
  "documents-needed": STAFF_WORD["documents-needed"],
  "documents-complete": STAFF_WORD["documents-complete"],
  "packet-sent": STAFF_WORD["packet-sent"],
  "insurer-reviewing": STAFF_WORD["insurer-reviewing"],
  paid: STAFF_WORD.paid, valuation: STAFF_WORD.valuation,
  checklist: STAFF_WORD.checklist, settled: STAFF_WORD.settled,
  declined: STAFF_WORD.declined, closed: STAFF_WORD.closed,
};

export const CLOSED: readonly MotorClaimState[] = ["closed", "paid",
  "declined", "settled"];

/** Depreciation "up to N years" bands as "from N years" bands. */
function bands(t: DataTerms): DepreciationBand[] {
  let from = 0;
  return t.depreciation.map((d) => {
    const band = { fromAgeYears: from, rateBps: Number(d.bps) };
    from = d.upToYears + 1;
    return band;
  });
}

export interface Linked {
  claim: Claim | null;
  policy: Policy;
  client: BrokerClient;
  vehicle: Vehicle | null;
  terms: MotorPolicyTerms;
  /** The finance company, when the vehicle is financed. */
  financeCompany: string | null;
  insurerName: string;
}

export function link(book: BrokerBook, policyId: string, claim: Claim | null)
  : Linked | null {
  const policy = book.policies.find((p) => p.id === policyId);
  const t = book.motorTerms.find((x) => x.policyId === policyId);
  const client = policy === undefined ? undefined
    : book.clients.find((c) => c.id === policy.clientId);
  if (policy === undefined || t === undefined || client === undefined) {
    return null;
  }
  const vid = claim?.motor?.vehicleId ?? policy.vehicleIds[0];
  return { claim, policy, client,
    vehicle: book.vehicles.find((x) => x.id === vid) ?? null,
    terms: { repairType: t.repairType, excess: fils(t.excessFils),
      excessAppliesWhenNotAtFault: t.excessAppliesWhen === "always",
      replacementCar: t.replacementCar, roadsideHelp: t.roadsideHelp,
      cashSettlementAllowed: t.cashSettlementAllowed,
      insurerAgreementNeededFirst: t.insurerAgreementFirst,
      depreciation: bands(t), insuredValue: policy.sumInsuredFils,
      startDate: policy.start, endDate: policy.end,
      premium: policy.premiumFils },
    financeCompany: t.financeCompany ?? null,
    insurerName: book.insurers.find((i) => i.id === policy.insurerId)
      ?.name ?? policy.insurerId };
}

/** The motor claims of the data set (they carry motor detail). */
export const motorClaims = (b: BrokerBook): Claim[] =>
  b.claims.filter((c) => c.kind === "motor" && c.motor !== undefined);

/** Live comprehensive policies a claim can be started on. */
export const claimablePolicies = (b: BrokerBook): Policy[] =>
  b.policies.filter((p) => (p.status === "live" ||
    p.status === "renewal-due")
    && b.motorTerms.some((t) => t.policyId === p.id));

const claimNumber = (c: { claimNo: string }): number =>
  Number(/(\d+)$/.exec(c.claimNo)?.[1] ?? 0);

export const readOf = (r: PoliceReportFacts): ReportRead => ({
  date: r.reportDate, reportNumber: r.reportNo, plate: r.plate,
  fault: r.faultSlip });

/** What the sample report says for a claim started here. */
export const sampleFor = (l: Linked, claimNo: string, on: string)
  : PoliceReportFacts => samplePoliceReport(claimNumber({ claimNo }),
  l.vehicle?.plate ?? "", on);

/**
 * The working record of a data-set claim before anyone touches it
 * here: what the data set already holds, mapped to the record.
 */
export function baseCase(l: Linked): McCase | null {
  const c = l.claim;
  const m = c?.motor;
  if (c === null || m === undefined) return null;
  const started = c.status === "started";
  const base = newCase(c.id, c.claimNo, c.policyId, BROKER_CLOCK);
  const shut = c.history.find((h) => h.status === "closed");
  const photos: McCase["photos"] = {};
  for (const p of m.photos) photos[ANGLE[p.angle]] = p.takenAt.slice(11);
  return { ...base, request: m.route === "garage" ? "repair"
    : m.route === "reimbursement" ? "paid-already" : "car-destroyed",
  report: readOf(m.police),
  confirmed: started ? {} : { date: true, reportNumber: true, plate: true,
    fault: true },
  photos, route: started ? null : m.route, routeReason: ROUTE_WHY[m.route],
  submittedOn: started ? null : c.filedOn, garageId: m.garageId ?? null,
  truckAt: m.recoveryTruck === true
    ? (c.history[0]?.at.slice(11) ?? "09:00") : null,
  milestone: milestoneOf(c.status as MotorClaimState),
  closed: m.route === "garage" && c.status === "closed"
    ? { on: (shut?.at ?? c.filedOn).slice(0, 10),
      at: (shut?.at ?? "").slice(11, 16) || BROKER_CLOCK } : null };
}

const ROUTE_WHY = { garage: "The client asks for the car to be repaired.",
  reimbursement: "The client has paid already and the policy allows " +
    "cash settlement.", "total-loss": "The client says the car is " +
    "destroyed." } as const;

/**
 * The insurer's garages for the policy's repair type in the client's
 * emirate, nearest first (ties by name): F0b's list plus the sample
 * garages added beside it.
 */
export function garagesNear(book: BrokerBook, l: Linked): Garage[] {
  const agency = l.terms.repairType === "agency";
  return [...book.garages, ...EXTRA_GARAGES].filter((g) =>
    g.insurerId === l.policy.insurerId && g.emirate === l.client.emirate
    && g.agency === agency).sort((a, b) => a.distanceKm - b.distanceKm
    || a.name.localeCompare(b.name));
}

export type WaitsOn = "employee" | "client" | "insurer" | "garage";

/** Who acts next on a claim in this state (BROKER-STATES.md). */
export const WAITING_ON: Record<MotorClaimState, WaitsOn | null> = {
  started: "client", submitted: "employee", received: "employee",
  "sent-to-insurer": "insurer", registered: "insurer",
  "surveyor-inspection": "insurer", "repair-order-issued": "garage",
  "parts-ordered": "garage", "in-repair": "garage",
  "ready-for-collection": "client", "documents-needed": "client",
  "documents-complete": "employee", "packet-sent": "insurer",
  "insurer-reviewing": "insurer", paid: null, valuation: "insurer",
  checklist: "employee", settled: null, declined: null, closed: null,
};

/** "Waiting for <seat>": the data-set motor claims whose next step is
 * that actor's, for the Homes to list pending work. */
export function claimsWaitingFor(b: BrokerBook, who: WaitsOn): Claim[] {
  return motorClaims(b).filter((c) =>
    WAITING_ON[c.status as MotorClaimState] === who);
}
