import { defineModule } from "../../kernel/define";
import { totalLossAuditDef, totalLossSlice } from "./slice";

/**
 * Motor claims, scenario C: total loss (broker only). Owns the total
 * loss slice and its audit lines; the screen is the component
 * `TotalLossClaim`, mounted by the broker motor claim page (W13a).
 * Registered for the broker sector only, so a bank seat never sees it.
 */
export default defineModule({
  id: "broker-motorclaims-total-loss",
  title: "Motor claims: total loss",
  sectors: ["broker"],
  slices: () => [totalLossSlice()],
  audit: () => [totalLossAuditDef()],
});
