/* Narrow input types owned by the motor claims logic. They carry no
   dependency on the broker data set: the screens map their records
   into these shapes. Money is integer fils; dates are ISO days
   (YYYY-MM-DD); instants are epoch milliseconds from the demo clock. */
import type { Fils } from "@payroll/engine";

export type RepairType = "agency" | "network-garage";

/** Fault slip label. The labels live in faultLabels.ts. */
export type FaultLabel = "green" | "red" | "white";

/** One row of the depreciation table: from this age in whole years. */
export interface DepreciationBand {
  readonly fromAgeYears: number;
  /** Basis points of insured value: 1500 = 15%. */
  readonly rateBps: number;
}

export interface MotorPolicyTerms {
  readonly repairType: RepairType;
  readonly excess: Fils;
  readonly excessAppliesWhenNotAtFault: boolean;
  readonly replacementCar: boolean;
  readonly roadsideHelp: boolean;
  readonly cashSettlementAllowed: boolean;
  readonly insurerAgreementNeededFirst: boolean;
  readonly depreciation: readonly DepreciationBand[];
  readonly insuredValue: Fils;
  readonly startDate: string;
  readonly endDate: string;
  readonly premium: Fils;
}

export const PHOTO_ANGLES = [
  "front", "rear", "left", "right", "damage-close-up", "odometer",
] as const;
export type PhotoAngle = (typeof PHOTO_ANGLES)[number];

export interface AccidentFacts {
  /** Accident date, or null when the report has not been read yet. */
  readonly date: string | null;
  readonly reportNumber: string | null;
  readonly plate: string | null;
  /** Null when the slip has not been read or confirmed. */
  readonly fault: FaultLabel | null;
  readonly photos: Readonly<Partial<Record<PhotoAngle, boolean>>>;
  readonly financed: boolean;
}

export type DocKey =
  | "police-report" | "tax-invoices" | "proof-of-payment"
  | "before-photos" | "after-photos" | "iban-certificate"
  | "finance-clearance" | "cancellation-or-transfer" | "spare-keys";

/** Which documents are present. Absent means not present. */
export type ClaimDocs = Readonly<Partial<Record<DocKey, boolean>>>;

export interface InsurerTargets {
  readonly hoursToRegister: number;
  readonly hoursToIssueRepairOrder: number;
}

export interface InboxMessage {
  readonly from: string;
  readonly subject: string;
  readonly body: string;
  readonly receivedAt: number;
}

/** What the client asks for. "unknown" when not yet clear. */
export type ClaimRequest =
  "repair" | "paid-already" | "car-destroyed" | "unknown";

export type ClaimRoute = "garage" | "reimbursement" | "total-loss";

/** Raised for input the logic cannot work with (never swallowed). */
export class MotorClaimError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MotorClaimError";
  }
}
