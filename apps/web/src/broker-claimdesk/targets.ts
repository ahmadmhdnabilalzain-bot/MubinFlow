/* Follow-up targets per insurer. They are settings the broker keeps for
   its own follow-up, not promises to anyone. The data set (F0b) gives the
   motor targets of each motor insurer (hours to register, hours to issue a
   repair order); this module adds the hours an insurer or health
   administrator has to decide a medical claim, and a register target for
   insurers the data set gives none. All fictional. */
import type { InsurerClaimSettings } from "./source";

export interface DeskTargets {
  /** Hours the insurer (or its administrator) has to register a claim
   * after it is sent. */
  registerHours: number;
  /** Hours to issue the repair order, once a motor claim is registered. */
  repairOrderHours: number;
  /** Hours to decide a medical claim or pre-authorisation, once it is
   * with the administrator. */
  medicalDecisionHours: number;
}

export type TargetKey = keyof DeskTargets;
export const TARGET_KEYS: readonly TargetKey[] = [
  "registerHours", "repairOrderHours", "medicalDecisionHours"];

export const FALLBACK_TARGETS: DeskTargets = {
  registerHours: 24, repairOrderHours: 48, medicalDecisionHours: 72 };

/** The decision hours per insurer for medical claims (this module's own
 * defaults; the data set has none), by insurer id. */
const MEDICAL_DECISION: Readonly<Record<string, number>> = {
  "ins-najma": 72, "ins-wahat": 72, "ins-sadaf": 96, "ins-ofuq": 72,
  "ins-hayat": 48, "ins-mizan": 72,
};

export type TargetOverrides =
  Readonly<Record<string, Readonly<Partial<DeskTargets>>>>;

/** The insurer's targets before any saved change: the data set's motor
 * targets, then this module's defaults. */
export function defaultTargets(insurerId: string,
  settings: readonly InsurerClaimSettings[] = []): DeskTargets {
  const s = settings.find((x) => x.insurerId === insurerId);
  return {
    registerHours: s?.hoursToRegister ?? FALLBACK_TARGETS.registerHours,
    repairOrderHours: s?.hoursToIssueRepairOrder
      ?? FALLBACK_TARGETS.repairOrderHours,
    medicalDecisionHours: MEDICAL_DECISION[insurerId]
      ?? FALLBACK_TARGETS.medicalDecisionHours };
}

/** The insurer's targets: its saved overrides over its defaults. */
export function targetsFor(insurerId: string,
  overrides: TargetOverrides = {},
  settings: readonly InsurerClaimSettings[] = []): DeskTargets {
  return { ...defaultTargets(insurerId, settings),
    ...(overrides[insurerId] ?? {}) };
}

/** A target is a whole number of hours, one to three hundred. */
export function validHours(n: number): boolean {
  return Number.isInteger(n) && n >= 1 && n <= 336;
}
