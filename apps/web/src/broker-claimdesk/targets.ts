/* Follow-up targets per insurer. They are settings the broker keeps for
   its own follow-up, not promises to anyone: the defaults below are
   fictional, one row per insurer of the sample panel. */
import type { InsurerTargets } from "../motorclaims";

export interface DeskTargets {
  /** Hours the insurer (or its administrator) has to register a claim
   * after it is sent. */
  registerHours: number;
  /** Hours to issue the repair order, once a motor claim is registered. */
  repairOrderHours: number;
  /** Hours to decide a medical claim or pre-authorisation, once it is
   * registered. */
  medicalDecisionHours: number;
}

export type TargetKey = keyof DeskTargets;
export const TARGET_KEYS: readonly TargetKey[] = [
  "registerHours", "repairOrderHours", "medicalDecisionHours"];

export const FALLBACK_TARGETS: DeskTargets = {
  registerHours: 24, repairOrderHours: 48, medicalDecisionHours: 72 };

const DEFAULTS: Readonly<Record<string, DeskTargets>> = {
  "ins-najma": { registerHours: 24, repairOrderHours: 48,
    medicalDecisionHours: 72 },
  "ins-wahat": { registerHours: 24, repairOrderHours: 72,
    medicalDecisionHours: 72 },
  "ins-sadaf": { registerHours: 36, repairOrderHours: 48,
    medicalDecisionHours: 96 },
  "ins-ofuq": { registerHours: 24, repairOrderHours: 48,
    medicalDecisionHours: 72 },
  "ins-hayat": { registerHours: 24, repairOrderHours: 48,
    medicalDecisionHours: 48 },
  "ins-mizan": { registerHours: 12, repairOrderHours: 36,
    medicalDecisionHours: 72 },
};

export type TargetOverrides =
  Readonly<Record<string, Readonly<Partial<DeskTargets>>>>;

/** The insurer's targets: its saved overrides over its defaults. */
export function targetsFor(insurerId: string,
  overrides: TargetOverrides = {}): DeskTargets {
  return { ...(DEFAULTS[insurerId] ?? FALLBACK_TARGETS),
    ...(overrides[insurerId] ?? {}) };
}

/** The motor claims logic's narrow type, for its timer functions. */
export function motorTargets(t: DeskTargets): InsurerTargets {
  return { hoursToRegister: t.registerHours,
    hoursToIssueRepairOrder: t.repairOrderHours };
}

/** A target is a whole number of hours, one to three hundred. */
export function validHours(n: number): boolean {
  return Number.isInteger(n) && n >= 1 && n <= 336;
}
