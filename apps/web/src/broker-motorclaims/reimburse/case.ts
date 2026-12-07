import type { Fils } from "@payroll/engine";
import type { MotorPolicyTerms } from "../../motorclaims";
import { DEFAULT_EXCESS, motorTermsFact } from "./termsFacts";

/**
 * The records the cash reimbursement and total loss screens read, as
 * narrow shapes: the broker data set (BrokerBook, F0b) satisfies them
 * as it is, so the module that mounts the screens passes its book in
 * and this folder never imports the data package (web code may do that
 * only in the adapter files: tests/unit/boundaries.test.ts).
 */
export interface ClaimIn {
  id: string; claimNo: string; kind: string; policyId: string;
  clientId: string; insurerId: string; claimantName: string;
  incidentOn: string; claimedFils: Fils; summary: string;
}
export interface PolicyIn {
  id: string; policyNo: string; insurerId: string; limits: string;
  start: string; end: string; sumInsuredFils: Fils; premiumFils: Fils;
  vehicleIds: readonly string[];
}
export interface VehicleIn {
  id: string; make: string; model: string; year: number; plate: string;
}
export interface MotorBook {
  today: string;
  claims: readonly ClaimIn[];
  policies: readonly PolicyIn[];
  clients: readonly { id: string; name: string }[];
  insurers: readonly { id: string; name: string;
    claimsContact: { name: string } }[];
  vehicles: readonly VehicleIn[];
  rating: { motor: readonly { insurerId: string; excessFils: Fils;
    addOns: readonly { kind: string; mode: string }[] }[] };
}

/**
 * One motor claim with everything the two screens read, mapped into the
 * narrow input types of the claims logic (apps/web/src/motorclaims).
 * Pure: no clock, no state.
 */
export interface MotorCase {
  claim: ClaimIn;
  policy: PolicyIn;
  client: { id: string; name: string };
  insurer: { id: string; name: string; claimsContact: { name: string } };
  vehicle: VehicleIn | null;
  terms: MotorPolicyTerms;
  /** Whole years from the vehicle's model year to the demo's today. */
  ageYears: number;
}

/** Terms of a motor policy: the rating facts for the excess and the
 * add-ons, this folder's table for cash settlement and depreciation. */
export function motorTerms(book: MotorBook, policy: PolicyIn)
  : MotorPolicyTerms {
  const rating = book.rating.motor.find((r) => r.insurerId
    === policy.insurerId);
  const included = (kind: string): boolean => rating?.addOns.some((a) =>
    a.kind === kind && a.mode === "included") === true;
  const fact = motorTermsFact(policy.insurerId);
  return {
    repairType: included("agency_repair") ? "agency" : "network-garage",
    excess: rating?.excessFils ?? DEFAULT_EXCESS,
    excessAppliesWhenNotAtFault: fact.excessAppliesWhenNotAtFault,
    replacementCar: included("replacement_car"),
    roadsideHelp: included("roadside_help"),
    cashSettlementAllowed: fact.cashSettlementAllowed
      && !policy.limits.toLowerCase().includes("third party"),
    insurerAgreementNeededFirst: fact.insurerAgreementNeededFirst,
    depreciation: fact.depreciation,
    insuredValue: policy.sumInsuredFils,
    startDate: policy.start,
    endDate: policy.end,
    premium: policy.premiumFils,
  };
}

/** The case of a motor claim, or null when the id is not a motor claim
 * (or a record it needs is missing). */
export function motorCase(book: MotorBook, claimId: string)
  : MotorCase | null {
  const claim = book.claims.find((c) => c.id === claimId);
  if (claim === undefined || claim.kind !== "motor") return null;
  const policy = book.policies.find((p) => p.id === claim.policyId);
  const client = book.clients.find((c) => c.id === claim.clientId);
  const insurer = book.insurers.find((i) => i.id === claim.insurerId);
  if (policy === undefined || client === undefined
    || insurer === undefined) return null;
  const vehicle = book.vehicles.find((v) => v.id === policy.vehicleIds[0])
    ?? null;
  const year = Number(book.today.slice(0, 4));
  return { claim, policy, client, insurer, vehicle,
    terms: motorTerms(book, policy),
    ageYears: vehicle === null ? 0 : Math.max(0, year - vehicle.year) };
}
