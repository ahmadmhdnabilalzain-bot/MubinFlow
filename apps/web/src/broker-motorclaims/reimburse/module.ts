import { defineModule } from "../../kernel/define";
import { reimbAuditDef, reimbSlice } from "./slice";

/**
 * Motor claims, scenario B: cash reimbursement (broker only). Owns the
 * reimbursement slice and its audit lines; the screen is the component
 * `ReimburseClaim`, mounted by the broker motor claim page (W13a).
 * Registered for the broker sector only, so a bank seat never sees it.
 */
export default defineModule({
  id: "broker-motorclaims-reimburse",
  title: "Motor claims: cash reimbursement",
  sectors: ["broker"],
  slices: () => [reimbSlice()],
  audit: () => [reimbAuditDef()],
});
