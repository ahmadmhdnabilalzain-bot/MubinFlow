import type { ClaimStatus } from "@payroll/demo-data/broker/types";
import type { Milestone } from "../motorclaims";

/** Where the repair tracker stands for a data-set claim status. */
export function milestoneFromStatus(s: ClaimStatus): Milestone | null {
  if (s === "accepted") return "repair-order";
  if (s === "settled") return "ready-for-collection";
  return null;
}
