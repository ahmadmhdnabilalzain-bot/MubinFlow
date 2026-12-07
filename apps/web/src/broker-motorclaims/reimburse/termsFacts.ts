import { fils, type Fils } from "@payroll/engine";

/**
 * The motor policy terms the broker data set (F0b) does not carry and
 * the cash reimbursement and total loss screens need: one row per
 * fictional insurer, fixed, no clock, no random numbers. Kept in the
 * app, not in the data package, because web code may not import the
 * data package outside the adapter (tests/unit/boundaries.test.ts).
 */

/** From this age in whole years, this share of the insured value is
 * taken off a total loss payout (basis points: 1500 = 15%). */
export interface DepreciationBandFact {
  fromAgeYears: number;
  rateBps: number;
}

export interface MotorTermsFact {
  insurerId: string;
  /** Does the policy let the client repair and be paid back in cash? */
  cashSettlementAllowed: boolean;
  /** Must the insurer agree before a cash repair starts? */
  insurerAgreementNeededFirst: boolean;
  /** Is the excess charged even when the client is not at fault? */
  excessAppliesWhenNotAtFault: boolean;
  depreciation: readonly DepreciationBandFact[];
}

const STANDARD: readonly DepreciationBandFact[] = [
  { fromAgeYears: 0, rateBps: 0 },
  { fromAgeYears: 1, rateBps: 1000 },
  { fromAgeYears: 2, rateBps: 1500 },
  { fromAgeYears: 4, rateBps: 2000 },
  { fromAgeYears: 6, rateBps: 3000 },
  { fromAgeYears: 9, rateBps: 4000 },
];

const GENTLE: readonly DepreciationBandFact[] = [
  { fromAgeYears: 0, rateBps: 0 },
  { fromAgeYears: 2, rateBps: 1000 },
  { fromAgeYears: 5, rateBps: 2000 },
  { fromAgeYears: 8, rateBps: 3000 },
];

export const MOTOR_TERMS_FACTS: readonly MotorTermsFact[] = [
  { insurerId: "ins-najma", cashSettlementAllowed: true,
    insurerAgreementNeededFirst: true,
    excessAppliesWhenNotAtFault: false, depreciation: STANDARD },
  { insurerId: "ins-wahat", cashSettlementAllowed: true,
    insurerAgreementNeededFirst: false,
    excessAppliesWhenNotAtFault: false, depreciation: GENTLE },
  { insurerId: "ins-sadaf", cashSettlementAllowed: false,
    insurerAgreementNeededFirst: true,
    excessAppliesWhenNotAtFault: true, depreciation: STANDARD },
  { insurerId: "ins-ofuq", cashSettlementAllowed: true,
    insurerAgreementNeededFirst: true,
    excessAppliesWhenNotAtFault: true, depreciation: GENTLE },
  { insurerId: "ins-hayat", cashSettlementAllowed: false,
    insurerAgreementNeededFirst: true,
    excessAppliesWhenNotAtFault: true, depreciation: STANDARD },
  { insurerId: "ins-mizan", cashSettlementAllowed: true,
    insurerAgreementNeededFirst: false,
    excessAppliesWhenNotAtFault: true, depreciation: STANDARD },
];

/** The facts for an insurer; a safe default when it has no row. */
export function motorTermsFact(insurerId: string): MotorTermsFact {
  return MOTOR_TERMS_FACTS.find((f) => f.insurerId === insurerId)
    ?? { insurerId, cashSettlementAllowed: false,
      insurerAgreementNeededFirst: true,
      excessAppliesWhenNotAtFault: true, depreciation: STANDARD };
}

/** Sample figure used where a policy has no excess of its own. */
export const DEFAULT_EXCESS: Fils = fils(50000n);
