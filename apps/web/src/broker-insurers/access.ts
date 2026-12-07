import type { DemoState } from "../demo/state";

/**
 * Who opens the insurer accounts: the principal broker (the General
 * manager seat) and the back office (finance officer and accountant).
 * The back office prepares a remittance; only the principal broker
 * releases it, and never one they prepared themselves.
 */
type Seat = Pick<DemoState, "role" | "seatGrants">;

export const mayUse = (s: Seat): boolean => s.role === "gm" ||
  s.seatGrants.some((g) => g === "finance_officer" || g === "accountant");

export const mayRelease = (s: Seat): boolean => s.role === "gm";

export const RELEASE_ONLY = "Only the principal broker releases a " +
  "remittance.";
export const NOT_YOUR_OWN = "The person who prepared a remittance cannot " +
  "release it.";

export interface ReleaseRule {
  show: boolean;
  enabled: boolean;
  /** Why it is disabled; null when it can be pressed. */
  reason: string | null;
}

/** The release button of one remittance: shown, enabled, and why not. */
export function releaseRule(s: Seat & Pick<DemoState, "readOnly">,
  me: string, preparedBy: string, released: boolean): ReleaseRule {
  if (released || s.readOnly) {
    return { show: false, enabled: false, reason: null };
  }
  if (!mayRelease(s)) {
    return { show: true, enabled: false, reason: RELEASE_ONLY };
  }
  if (me === preparedBy) {
    return { show: true, enabled: false, reason: NOT_YOUR_OWN };
  }
  return { show: true, enabled: true, reason: null };
}
