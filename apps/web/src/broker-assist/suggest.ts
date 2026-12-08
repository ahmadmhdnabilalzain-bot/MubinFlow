import { isLive } from "../broker-portal/scope";
import { SUGGEST } from "./words";
import type { Ctx } from "./types";

/**
 * The questions offered as first steps and in a refusal: only ones this
 * person's account can answer well (no hospital question for a client
 * with no medical policy; the plan's own name for a company).
 */
export function suggestionsOf(c: Ctx): readonly string[] {
  if (c.viewer.kind === "individual") {
    const live = c.scope?.policies.filter(isLive) ?? [];
    const medical = live.some((p) => p.line === "medical");
    const motor = live.some((p) => p.line === "motor");
    return [...(medical ? [SUGGEST.network] : []),
      motor || !medical ? SUGGEST.car : SUGGEST.medical,
      SUGGEST.owe, SUGGEST.renew];
  }
  if (c.viewer.kind === "company") {
    const plan = c.company?.categories[0]?.planName;
    return [SUGGEST.headcount, SUGGEST.groupNetwork, SUGGEST.invoices,
      plan === undefined ? SUGGEST.fleet : `What does ${plan} cover?`];
  }
  return SUGGEST.staff;
}
