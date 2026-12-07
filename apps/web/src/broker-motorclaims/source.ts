import { fils, type Fils } from "@payroll/engine";
import {
  garagesFor, samplePoliceReport, type BrokerBook, type BrokerClient,
  type Claim, type ClaimStatus, type GarageTier, type MotorGarage,
  type Policy, type SamplePoliceReport, type Vehicle,
} from "@payroll/demo-data/broker-w13a";
import type {
  DepreciationBand, Milestone, MotorPolicyTerms,
} from "../motorclaims";
import { newCase } from "./flow";
import type { McCase, ReportRead } from "./state";

/**
 * Maps the broker data set into the narrow shapes the motor claims
 * logic takes. Read only: nothing here changes the data set. The sample
 * policy rules (repair type, add-ons, cash settlement) are worked out
 * from the policy's own id, so they are the same every run; they are
 * sample terms, not wording from any real insurer.
 */
/* The only file of this module that reads the data set (boundaries
   test): the rest import these names from here. */
export {
  addDays, buildBrokerBook, GARAGE_SLOTS,
} from "@payroll/demo-data/broker-w13a";
export type { BrokerBook, MotorGarage };

/** Where the repair tracker stands for a data-set claim status. */
export function milestoneFromStatus(st: ClaimStatus): Milestone | null {
  if (st === "accepted") return "repair-order";
  if (st === "settled") return "ready-for-collection";
  return null;
}

export const DEPRECIATION: readonly DepreciationBand[] = [
  { fromAgeYears: 0, rateBps: 0 }, { fromAgeYears: 1, rateBps: 1000 },
  { fromAgeYears: 3, rateBps: 2000 }, { fromAgeYears: 5, rateBps: 3000 },
];

const num = (id: string): number =>
  [...id].reduce((s, ch) => s + ch.charCodeAt(0), 0);

export const isMotor = (p: Policy): boolean => p.kind.startsWith("motor");

export function excessOf(p: Policy): Fils {
  const m = /excess AED (\d+)/.exec(p.limits);
  return fils(BigInt(m === null ? 0 : Number(m[1]) * 100));
}

export function termsOf(p: Policy): MotorPolicyTerms {
  const n = num(p.id);
  const comp = p.kind === "motor_comprehensive";
  return {
    repairType: comp && n % 2 === 0 ? "agency" : "network-garage",
    excess: excessOf(p),
    excessAppliesWhenNotAtFault: false,
    replacementCar: comp && n % 3 === 0,
    roadsideHelp: comp && n % 2 === 1,
    cashSettlementAllowed: comp && n % 4 !== 0,
    insurerAgreementNeededFirst: true,
    depreciation: DEPRECIATION,
    insuredValue: p.sumInsuredFils,
    startDate: p.start, endDate: p.end, premium: p.premiumFils,
  };
}

export const tierOf = (t: MotorPolicyTerms): GarageTier =>
  t.repairType === "agency" ? "agency" : "network";

export interface Linked {
  claim: Claim | null;
  policy: Policy;
  client: BrokerClient;
  vehicle: Vehicle | null;
  terms: MotorPolicyTerms;
  insurerName: string;
}

export function link(book: BrokerBook, policyId: string, claim: Claim | null)
  : Linked | null {
  const policy = book.policies.find((p) => p.id === policyId);
  const client = policy === undefined ? undefined
    : book.clients.find((c) => c.id === policy.clientId);
  if (policy === undefined || client === undefined || !isMotor(policy)) {
    return null;
  }
  const v = policy.vehicleIds[0];
  return { claim, policy, client,
    vehicle: book.vehicles.find((x) => x.id === v) ?? null,
    terms: termsOf(policy),
    insurerName: book.insurers.find((i) => i.id === policy.insurerId)
      ?.name ?? policy.insurerId };
}

export const motorClaims = (b: BrokerBook): Claim[] =>
  b.claims.filter((c) => c.kind === "motor");

const claimNumber = (c: Claim): number =>
  Number(/(\d+)$/.exec(c.claimNo)?.[1] ?? 0);

/** What the sample report says for one claim of the data set. */
export function sampleFor(l: Linked, n: number, incident: string)
  : SamplePoliceReport {
  return samplePoliceReport(n, l.vehicle?.plate ?? "", incident);
}

export const readOf = (r: SamplePoliceReport): ReportRead => ({
  date: r.accidentDate, reportNumber: r.reportNumber, plate: r.plate,
  fault: r.fault });

/**
 * The working record of a data-set claim before anyone touches it here:
 * an open claim starts unread; one the insurer is already handling
 * starts submitted, read, confirmed and fully photographed.
 */
export function baseCase(l: Linked): McCase | null {
  const c = l.claim;
  if (c === null) return null;
  const base = newCase(c.id, c.claimNo, c.policyId);
  const open = c.status === "reported" || c.status === "documents_pending";
  if (open) return { ...base, request: "repair" };
  const rep = readOf(sampleFor(l, claimNumber(c), c.incidentOn));
  const angles = ["front", "rear", "left", "right", "damage-close-up",
    "odometer"] as const;
  return { ...base, request: "repair", report: rep,
    confirmed: { date: true, reportNumber: true, plate: true, fault: true },
    photos: Object.fromEntries(angles.map((a, i) =>
      [a, `10:${String(i * 4).padStart(2, "0")}`])),
    route: "garage", routeReason: "The client asks for the car to be " +
      "repaired.", submittedOn: c.filedOn,
    garageId: garageFor(l)?.id ?? null,
    milestone: milestoneFromStatus(c.status) };
}

export function garagesNear(l: Linked): MotorGarage[] {
  return garagesFor(tierOf(l.terms), l.policy.insurerId,
    l.client.emirate);
}

/** The garage a data-set claim names, else the nearest. */
function garageFor(l: Linked): MotorGarage | undefined {
  const near = garagesNear(l);
  return near.find((g) => g.name === l.claim?.garage) ?? near[0];
}
