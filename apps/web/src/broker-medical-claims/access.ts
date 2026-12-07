import type { Role } from "../demo/state";

/**
 * Who may open the medical claims pages: the principal broker (gm), the
 * sales manager and the producer or account handler (employee). Back
 * office, HR and the IT seat do not: the IT seat sees no pay and these
 * pages carry amounts. The module is for the broker sector only, so a
 * bank or insurer seat never reaches it, whatever its role.
 */
export const MEDICAL_ROLES: readonly Role[] = ["gm", "manager", "employee"];

export function mayOpenMedicalClaims(role: Role, sector: string): boolean {
  return sector === "broker" && MEDICAL_ROLES.includes(role);
}
