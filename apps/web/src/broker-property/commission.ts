import { fils, mulDiv, type Fils } from "@payroll/engine";
import { insurerById } from "./panel";

/**
 * The commission a company property policy earns, on the insurer's own
 * statement (never kept out of the premium). The rate is the Demo
 * insurer's SAMPLE rate in basis points of the net premium, whole fils,
 * half up. It is shown on the policy as "expected": it becomes income
 * when the insurer's statement arrives, like every other policy.
 */
export const commissionBpsOf = (insurerId: string): number =>
  insurerById(insurerId)?.commissionBps ?? 0;

export const expectedCommission = (netFils: Fils, insurerId: string)
  : Fils => fils(mulDiv(netFils, BigInt(commissionBpsOf(insurerId)),
  10_000n, "HALF_UP"));

/** "15%" or "12.5%" from basis points. */
export const pctOfBp = (bp: number): string =>
  `${String(bp / 100)}%`;
